const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const mongoose = require("mongoose");
const express = require("express");
const request = require("supertest");

const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Rental = require("../models/Rental");
const Maintenance = require("../models/Maintenance");
const Payment = require("../models/Payment");

const {
    createBookingRouter
} = require("../routes/bookingRoutes");

const {
    withDatabaseBookingLock
} = require("../services/bookingDatabaseLockService");

const execute = promisify(execFile);
const mongoUri = "mongodb://mongodb:27017";
const base = "/api/bookings";

function validateTestDatabase(dbName) {
    assert.match(
        dbName,
        /^autorent_book_mp_[a-f0-9]{32}$/
    );
}

function dateAfter(days) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + days);
    return date;
}

async function createVehicle() {
    return Vehicle.create({
        registrationNumber: "MP-" + randomUUID(),
        brand: "Toyota",
        model: "Aqua",
        year: 2020,
        type: "Car",
        transmission: "Automatic",
        dailyRate: 5000,
        mileage: 10000,
        status: "Available"
    });
}

async function createBooking(vehicle) {
    return Booking.create({
        customerId: new mongoose.Types.ObjectId(),
        vehicleId: vehicle._id,
        startDate: dateAfter(5),
        endDate: dateAfter(8),
        dailyRateSnapshot: 5000,
        totalAmount: 15000,
        status: "Pending"
    });
}

// Each worker runs in an independent Node.js process.
async function runWorker(dbName, bookingId, action) {
    validateTestDatabase(dbName);

    assert.match(bookingId, /^[a-f0-9]{24}$/);

    try {
        await mongoose.connect(mongoUri, {
            dbName,
            autoIndex: false,
            autoCreate: false,
            serverSelectionTimeoutMS: 15000
        });

        assert.equal(mongoose.connection.name, dbName);

        const app = express();

        app.use(express.json());

        // Test-only authenticated staff context.
        app.use(
            base,
            createBookingRouter((req, res, next) => {
                req.user = {
                    _id: new mongoose.Types.ObjectId(),
                    role: "Staff"
                };

                next();
            })
        );

        let response;

        if (action === "approve") {
            response = await request(app)
                .patch(`${base}/${bookingId}/status`)
                .send({ status: "Approved" });

        } else if (action === "delete") {
            response = await request(app)
                .delete(`${base}/${bookingId}`);

        } else {
            throw new Error("Unsupported worker action");
        }

        console.log(JSON.stringify({
            pid: process.pid,
            status: response.status,
            body: response.body
        }));

    } finally {
        await mongoose.disconnect();
    }
}

async function startWorker(dbName, booking, action) {
    const result = await execute(
        process.execPath,
        [
            __filename,
            "worker",
            dbName,
            String(booking._id),
            action
        ],
        {
            timeout: 30000,
            windowsHide: true
        }
    );

    return JSON.parse(result.stdout.trim());
}

async function parallelWorkers(tasks) {
    const results = await Promise.allSettled(tasks);

    const failure = results.find(
        result => result.status === "rejected"
    );

    if (failure) {
        throw failure.reason;
    }

    return results.map(result => result.value);
}

async function run() {
    const dbName = "autorent_book_mp_" +
        randomUUID().replace(/-/g, "");

    validateTestDatabase(dbName);

    let passed = 0;

    function pass(message) {
        passed++;
        console.log(`PASS: ${message}`);
    }

    try {
        await mongoose.connect(mongoUri, {
            dbName,
            serverSelectionTimeoutMS: 15000
        });

        assert.equal(mongoose.connection.name, dbName);

        console.log("Connected to isolated MongoDB:", dbName);

        await Promise.all([
            Booking.init(),
            Vehicle.init(),
            Rental.init(),
            Maintenance.init(),
            Payment.init()
        ]);

        const locks = mongoose.connection.db.collection(
            "booking_vehicle_locks"
        );

        // Scenario 1: Overlapping approvals from independent processes.
        for (let round = 0; round < 5; round++) {
            const vehicle = await createVehicle();

            const first = await createBooking(vehicle);
            const second = await createBooking(vehicle);

            const results = await parallelWorkers([
                startWorker(dbName, first, "approve"),
                startWorker(dbName, second, "approve")
            ]);

            assert.notEqual(results[0].pid, results[1].pid);

            assert.notEqual(results[0].pid, process.pid);
            assert.notEqual(results[1].pid, process.pid);

            assert.deepEqual(
                results.map(r => r.status).sort((a, b) => a - b),
                [200, 409]
            );

            assert.equal(
                await Booking.countDocuments({
                    vehicleId: vehicle._id,
                    status: "Approved"
                }),
                1
            );

            assert.equal(
                await locks.countDocuments(),
                0
            );
        }

        pass("Independent backend processes prevent overlapping approvals");

        // Scenario 2: An existing database lock blocks another process.
        {
            const vehicle = await createVehicle();
            const booking = await createBooking(vehicle);

            await withDatabaseBookingLock(
                vehicle._id,
                async () => {
                    const result = await startWorker(
                        dbName,
                        booking,
                        "approve"
                    );

                    assert.notEqual(result.pid, process.pid);
                    assert.equal(result.status, 503);

                    const stored = await Booking.findById(
                        booking._id
                    );

                    assert.equal(stored.status, "Pending");
                }
            );

            assert.equal(await locks.countDocuments(), 0);

            const approved = await startWorker(
                dbName,
                booking,
                "approve"
            );

            assert.equal(approved.status, 200);

            pass("Shared lock blocks another process until released");
        }

        // Scenario 3: Deletion cannot bypass a shared lock.
        {
            const vehicle = await createVehicle();
            const booking = await createBooking(vehicle);

            await withDatabaseBookingLock(
                vehicle._id,
                async () => {
                    const result = await startWorker(
                        dbName,
                        booking,
                        "delete"
                    );

                    assert.equal(result.status, 503);
                    assert.ok(await Booking.findById(booking._id));
                }
            );

            const deleted = await startWorker(
                dbName,
                booking,
                "delete"
            );

            assert.equal(deleted.status, 204);
            assert.equal(
                await Booking.findById(booking._id),
                null
            );

            assert.equal(await locks.countDocuments(), 0);

            pass("Shared database lock protects booking deletion");
        }

        // Scenario 4: Different vehicles can be approved independently.
        {
            const firstVehicle = await createVehicle();
            const secondVehicle = await createVehicle();

            const first = await createBooking(firstVehicle);
            const second = await createBooking(secondVehicle);

            const results = await parallelWorkers([
                startWorker(dbName, first, "approve"),
                startWorker(dbName, second, "approve")
            ]);

            assert.notEqual(results[0].pid, results[1].pid);

            assert.deepEqual(
                results.map(r => r.status),
                [200, 200]
            );

            assert.equal(await locks.countDocuments(), 0);

            pass("Different vehicles can be approved by different processes");
        }

        // Scenario 5: Failed operation releases its database lock.
        {
            const vehicle = await createVehicle();

            await assert.rejects(
                withDatabaseBookingLock(
                    vehicle._id,
                    async () => {
                        throw new Error("Expected operation failure");
                    }
                ),
                /Expected operation failure/
            );

            assert.equal(await locks.countDocuments(), 0);

            pass("Failed operation releases its shared database lock");
        }

        console.log(
            `\nSUCCESS: ${passed} multi-process integration scenarios passed`
        );

    } finally {
        try {
            if (
                mongoose.connection.readyState === 1 &&
                mongoose.connection.name === dbName &&
                /^autorent_book_mp_[a-f0-9]{32}$/.test(dbName)
            ) {
                await mongoose.connection.dropDatabase();

                console.log(
                    "Temporary multi-process database removed"
                );
            }
        } finally {
            await mongoose.disconnect();
        }
    }
}

const task = process.argv[2] === "worker"
    ? runWorker(
        process.argv[3],
        process.argv[4],
        process.argv[5]
    )
    : run();

task.catch(error => {
    console.error("MULTI-PROCESS TEST FAILED:", error);
    process.exitCode = 1;
});
