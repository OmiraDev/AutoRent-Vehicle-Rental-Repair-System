const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");

const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Maintenance = require("../models/Maintenance");
const Rental = require("../models/Rental");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const dbName = "autorent_booking_test_" +
    randomUUID().replace(/-/g, "");

function dateAfter(days) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() + days);
    return date;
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
            Maintenance.init(),
            Rental.init()
        ]);

        const customerId = new mongoose.Types.ObjectId();

        const startDate = dateAfter(5);
        const endDate = dateAfter(8);

        const vehicle = await Vehicle.create({
            registrationNumber: "BOOKING-IT-001",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Car",
            transmission: "Automatic",
            dailyRate: 5500.50,
            mileage: 10000,
            status: "Available"
        });

        const vehicleId = String(vehicle._id);

        async function availability(
            start = startDate,
            end = endDate
        ) {
            return checkVehicleAvailability(
                vehicleId,
                start,
                end
            );
        }

        assert.equal((await availability()).available, true);
        pass("Available vehicle detected in MongoDB");

        const booking = await Booking.create({
            customerId,
            vehicleId: vehicle._id,
            startDate,
            endDate,
            dailyRateSnapshot: 5500.50,
            totalAmount: 16501.50,
            status: "Pending"
        });

        const saved = await Booking.findById(booking._id);

        assert.ok(saved);
        assert.equal(String(saved.customerId), String(customerId));
        assert.equal(saved.dailyRateSnapshot, 5500.50);
        assert.equal(saved.totalAmount, 16501.50);
        assert.equal(saved.status, "Pending");

        pass("Booking persisted with correct pricing snapshot");

        assert.equal((await availability()).available, true);
        pass("Pending booking does not block availability");

        booking.status = "Approved";
        await booking.save();

        assert.equal(
            (await availability()).reason,
            "Vehicle has a conflicting booking"
        );

        pass("Overlapping approved booking detected");

        assert.equal(
            (await availability(endDate, dateAfter(10))).available,
            true
        );

        pass("Non-overlapping booking dates allowed");

        booking.status = "Cancelled";
        await booking.save();

        assert.equal((await availability()).available, true);
        pass("Cancelled booking releases availability");

        const maintenance = await Maintenance.create({
            vehicleId: vehicle._id,
            type: "Service",
            description: "Integration test maintenance",
            startDate,
            endDate,
            cost: 5000,
            status: "Scheduled"
        });

        assert.equal(
            (await availability()).reason,
            "Vehicle has conflicting maintenance"
        );

        pass("Scheduled maintenance conflict detected");

        maintenance.status = "Completed";
        maintenance.completedAt = new Date();
        await maintenance.save();

        assert.equal((await availability()).available, true);
        pass("Completed maintenance does not block availability");

        const rental = await Rental.create({
            bookingId: booking._id,
            pickupDate: startDate,
            expectedReturnDate: endDate,
            pickupMileage: 10000,
            status: "Active"
        });

        assert.equal(
            (await availability()).reason,
            "Vehicle has an active rental"
        );

        pass("Active rental conflict detected");

        rental.status = "Completed";
        await rental.save();

        assert.equal((await availability()).available, true);
        pass("Completed rental releases availability");

        vehicle.status = "Unavailable";
        await vehicle.save();

        assert.equal(
            (await availability()).reason,
            "Vehicle is not available"
        );

        pass("Unavailable vehicle detected");

        vehicle.status = "Available";
        await vehicle.save();

        await Rental.deleteOne({ _id: rental._id });
        await Booking.deleteOne({ _id: booking._id });

        assert.equal(
            await Booking.findById(booking._id),
            null
        );

        pass("Booking deletion persisted in MongoDB");

        console.log(`\nSUCCESS: ${passed} MongoDB integration checks passed`);

    } finally {
        try {
            if (
                mongoose.connection.readyState === 1 &&
                mongoose.connection.name === dbName &&
                dbName.startsWith("autorent_booking_test_")
            ) {
                await mongoose.connection.dropDatabase();
                console.log("Temporary test database removed");
            }
        } finally {
            await mongoose.disconnect();
        }
    }
}

run().catch(error => {
    console.error("INTEGRATION TEST FAILED:", error);
    process.exitCode = 1;
});
