const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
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

const dbName = "autorent_booking_conc_test_" +
    randomUUID().replace(/-/g, "");

const base = "/api/bookings";

function dateAfter(days) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + days);
    return date;
}

// Test-only identity fixture
function createTestApi() {
    const app = express();

    app.use(express.json());

    const staffUser = {
        _id: new mongoose.Types.ObjectId(),
        role: "Staff"
    };

    app.use(
        base,
        createBookingRouter((req, res, next) => {
            req.user = staffUser;
            next();
        })
    );

    return request(app);
}

async function createVehicle() {
    return Vehicle.create({
        registrationNumber: "CON-" + randomUUID(),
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

async function createPendingBooking(
    vehicle,
    startDay = 5,
    endDay = 8
) {
    return Booking.create({
        customerId: new mongoose.Types.ObjectId(),
        vehicleId: vehicle._id,
        startDate: dateAfter(startDay),
        endDate: dateAfter(endDay),
        dailyRateSnapshot: 5000,
        totalAmount: (endDay - startDay) * 5000,
        status: "Pending"
    });
}

async function run() {
    let passed = 0;

    function pass(message) {
        passed++;
        console.log(`PASS: ${message}`);
    }

    try {
        await mongoose.connect(
            "mongodb://mongodb:27017",
            {
                dbName,
                serverSelectionTimeoutMS: 15000
            }
        );

        assert.equal(mongoose.connection.name, dbName);

        console.log("Connected to isolated MongoDB:", dbName);

        await Promise.all([
            Booking.init(),
            Vehicle.init(),
            Rental.init(),
            Maintenance.init(),
            Payment.init()
        ]);

        const api = createTestApi();

        function approve(booking) {
            return api.patch(`${base}/${booking._id}/status`)
                .send({ status: "Approved" });
        }

        function cancel(booking) {
            return api.patch(`${base}/${booking._id}/status`)
                .send({ status: "Cancelled" });
        }

        function remove(booking) {
            return api.delete(`${base}/${booking._id}`);
        }

        // Scenario 1: Overlapping concurrent approvals
        for (let round = 0; round < 5; round++) {
            const vehicle = await createVehicle();

            const first = await createPendingBooking(vehicle);
            const second = await createPendingBooking(vehicle);

            const responses = await Promise.all([
                approve(first),
                approve(second)
            ]);

            const statuses = responses
                .map(r => r.status)
                .sort((a, b) => a - b);

            assert.deepEqual(statuses, [200, 409]);

            assert.equal(
                await Booking.countDocuments({
                    vehicleId: vehicle._id,
                    status: "Approved"
                }),
                1
            );

            assert.equal(
                await Booking.countDocuments({
                    vehicleId: vehicle._id,
                    status: "Pending"
                }),
                1
            );
        }

        pass("Overlapping approvals prevented across five rounds");

        // Scenario 2: Duplicate approval
        {
            const vehicle = await createVehicle();
            const booking = await createPendingBooking(vehicle);

            const responses = await Promise.all([
                approve(booking),
                approve(booking)
            ]);

            assert.deepEqual(
                responses.map(r => r.status).sort((a, b) => a - b),
                [200, 409]
            );

            assert.equal(
                (await Booking.findById(booking._id)).status,
                "Approved"
            );

            pass("Duplicate concurrent approval rejected");
        }

        // Scenario 3: Approval and cancellation
        {
            const vehicle = await createVehicle();
            const booking = await createPendingBooking(vehicle);

            const [approval, cancellation] =
                await Promise.all([
                    approve(booking),
                    cancel(booking)
                ]);

            assert.ok([200, 409].includes(approval.status));
            assert.equal(cancellation.status, 200);

            assert.equal(
                (await Booking.findById(booking._id)).status,
                "Cancelled"
            );

            pass("Concurrent approval and cancellation remain consistent");
        }

        // Scenario 4: Approval and deletion
        {
            const vehicle = await createVehicle();
            const booking = await createPendingBooking(vehicle);

            const [approval, deletion] =
                await Promise.all([
                    approve(booking),
                    remove(booking)
                ]);

            const stored = await Booking.findById(booking._id);

            if (approval.status === 200) {
                assert.equal(deletion.status, 409);
                assert.ok(stored);
                assert.equal(stored.status, "Approved");
            } else {
                assert.equal(approval.status, 404);
                assert.equal(deletion.status, 204);
                assert.equal(stored, null);
            }

            pass("Concurrent approval and deletion preserve consistency");
        }

        // Scenario 5: Non-overlapping bookings
        {
            const vehicle = await createVehicle();

            const first = await createPendingBooking(vehicle, 5, 8);
            const second = await createPendingBooking(vehicle, 8, 11);

            const responses = await Promise.all([
                approve(first),
                approve(second)
            ]);

            assert.deepEqual(
                responses.map(r => r.status),
                [200, 200]
            );

            assert.equal(
                await Booking.countDocuments({
                    vehicleId: vehicle._id,
                    status: "Approved"
                }),
                2
            );

            pass("Non-overlapping concurrent approvals allowed");
        }

        // Scenario 6: Different vehicles
        {
            const firstVehicle = await createVehicle();
            const secondVehicle = await createVehicle();

            const first = await createPendingBooking(firstVehicle);
            const second = await createPendingBooking(secondVehicle);

            const responses = await Promise.all([
                approve(first),
                approve(second)
            ]);

            assert.deepEqual(
                responses.map(r => r.status),
                [200, 200]
            );

            assert.equal(
                (await Booking.findById(first._id)).status,
                "Approved"
            );

            assert.equal(
                (await Booking.findById(second._id)).status,
                "Approved"
            );

            pass("Concurrent approvals for different vehicles allowed");
        }

        console.log(
            `\nSUCCESS: ${passed} concurrency scenarios passed`
        );

    } finally {
        try {
            if (
                mongoose.connection.readyState === 1 &&
                mongoose.connection.name === dbName &&
                dbName.startsWith(
                    "autorent_booking_conc_test_"
                )
            ) {
                await mongoose.connection.dropDatabase();
                console.log("Temporary concurrency database removed");
            }
        } finally {
            await mongoose.disconnect();
        }
    }
}

run().catch(error => {
    console.error("CONCURRENCY TEST FAILED:", error);
    process.exitCode = 1;
});
