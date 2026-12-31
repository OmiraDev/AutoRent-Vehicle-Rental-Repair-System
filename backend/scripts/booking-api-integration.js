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

const dbName = "autorent_booking_api_test_" +
    randomUUID().replace(/-/g, "");

const base = "/api/bookings";

function dateAfter(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

// Test-only identity fixture.
// Never registered in the production application.
function api(user) {
    const app = express();

    app.use(express.json());

    function protect(req, res, next) {
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        req.user = user;
        next();
    }

    app.use(base, createBookingRouter(protect));

    return request(app);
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

        const customerId = new mongoose.Types.ObjectId();
        const otherCustomerId = new mongoose.Types.ObjectId();

        const customer = api({
            _id: customerId,
            role: "Customer"
        });

        const otherCustomer = api({
            _id: otherCustomerId,
            role: "Customer"
        });

        const staff = api({
            _id: new mongoose.Types.ObjectId(),
            role: "Staff"
        });

        const anonymous = api();

        const vehicle = await Vehicle.create({
            registrationNumber: "BOOKING-API-001",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Car",
            transmission: "Automatic",
            dailyRate: 5500.50,
            mileage: 10000,
            status: "Available"
        });

        const payload = {
            vehicleId: String(vehicle._id),
            startDate: dateAfter(5),
            endDate: dateAfter(8)
        };

        // Authentication boundary
        await anonymous.get(base).expect(401);

        await anonymous.post(base)
            .send(payload)
            .expect(401);

        await anonymous.get(`${base}/availability`)
            .query(payload)
            .expect(401);

        pass("Unauthenticated requests rejected by test boundary");

        // Availability and price estimate
        const estimate = await customer
            .get(`${base}/availability`)
            .query(payload)
            .expect(200);

        assert.equal(estimate.body.data.available, true);
        assert.equal(estimate.body.data.durationDays, 3);
        assert.equal(estimate.body.data.estimatedCost, 16501.50);

        pass("Availability API returns correct database price");

        // Reject client-controlled prices
        await customer.post(base)
            .send({
                ...payload,
                totalAmount: 1
            })
            .expect(400);

        assert.equal(await Booking.countDocuments(), 0);

        pass("Client-controlled price rejected without database write");

        // Reject creation by Staff
        await staff.post(base)
            .send(payload)
            .expect(403);

        assert.equal(await Booking.countDocuments(), 0);

        pass("Staff cannot create customer bookings");

        // Create actual booking
        const created = await customer.post(base)
            .send(payload)
            .expect(201);

        const bookingId = created.body.data._id;

        const stored = await Booking.findById(bookingId);

        assert.ok(stored);
        assert.equal(String(stored.customerId), String(customerId));
        assert.equal(stored.status, "Pending");
        assert.equal(stored.dailyRateSnapshot, 5500.50);
        assert.equal(stored.totalAmount, 16501.50);

        pass("POST creates a real MongoDB booking");

        // Second customer's booking
        const otherCreated = await otherCustomer.post(base)
            .send(payload)
            .expect(201);

        const otherBookingId = otherCreated.body.data._id;

        // List ownership
        const list = await customer.get(base).expect(200);

        assert.equal(list.body.data.length, 1);
        assert.equal(list.body.data[0]._id, bookingId);

        pass("GET list returns only customer-owned bookings");

        // Staff can access all bookings
        const staffList = await staff.get(base)
            .query({ page: 1, limit: 1 })
            .expect(200);

        assert.equal(staffList.body.data.length, 1);
        assert.equal(
            staffList.body.pagination.hasNextPage,
            true
        );

        const allBookings = await staff.get(base).expect(200);

        assert.equal(allBookings.body.data.length, 2);

        pass("Staff listing and pagination work with MongoDB");

        // Booking details
        const detail = await customer
            .get(`${base}/${bookingId}`)
            .expect(200);

        assert.equal(detail.body.data._id, bookingId);

        pass("GET booking details returns stored document");

        // Ownership protection
        await otherCustomer
            .get(`${base}/${bookingId}`)
            .expect(404);

        await otherCustomer
            .patch(`${base}/${bookingId}`)
            .send({
                startDate: dateAfter(5),
                endDate: dateAfter(9)
            })
            .expect(404);

        await otherCustomer
            .delete(`${base}/${bookingId}`)
            .expect(404);

        assert.ok(await Booking.findById(bookingId));

        pass("Cross-customer read, update and delete blocked");

        // Change current vehicle price
        vehicle.dailyRate = 6000.25;
        await vehicle.save();

        // Update booking dates
        await customer.patch(`${base}/${bookingId}`)
            .send({
                startDate: dateAfter(5),
                endDate: dateAfter(9)
            })
            .expect(200);

        const updated = await Booking.findById(bookingId);

        assert.equal(updated.totalAmount, 24001);
        assert.equal(updated.dailyRateSnapshot, 6000.25);
        assert.equal(
            updated.endDate.toISOString().slice(0, 10),
            dateAfter(9)
        );

        pass("PATCH updates dates and reprices booking in MongoDB");

        // Role-based approval protection
        await customer
            .patch(`${base}/${bookingId}/status`)
            .send({ status: "Approved" })
            .expect(403);

        pass("Customer cannot approve own booking");

        // Staff approval
        await staff
            .patch(`${base}/${bookingId}/status`)
            .send({ status: "Approved" })
            .expect(200);

        assert.equal(
            (await Booking.findById(bookingId)).status,
            "Approved"
        );

        pass("Staff approval persisted in MongoDB");

        // Reject overlapping approval
        await staff
            .patch(`${base}/${otherBookingId}/status`)
            .send({ status: "Approved" })
            .expect(409);

        assert.equal(
            (await Booking.findById(otherBookingId)).status,
            "Pending"
        );

        pass("Overlapping booking approval rejected");

        // Availability after approval
        const unavailable = await customer
            .get(`${base}/availability`)
            .query(payload)
            .expect(200);

        assert.equal(unavailable.body.data.available, false);

        pass("Availability API detects approved booking conflict");

        // Protect approved booking
        await customer
            .delete(`${base}/${bookingId}`)
            .expect(409);

        assert.ok(await Booking.findById(bookingId));

        pass("Approved booking cannot be deleted");

        // Cancellation
        await customer
            .patch(`${base}/${bookingId}/status`)
            .send({ status: "Cancelled" })
            .expect(200);

        assert.equal(
            (await Booking.findById(bookingId)).status,
            "Cancelled"
        );

        pass("Customer cancellation persisted in MongoDB");

        // Delete cancelled booking
        await customer
            .delete(`${base}/${bookingId}`)
            .expect(204);

        assert.equal(await Booking.findById(bookingId), null);

        pass("DELETE permanently removes eligible booking");

        // Confirm availability restored
        const restored = await customer
            .get(`${base}/availability`)
            .query(payload)
            .expect(200);

        assert.equal(restored.body.data.available, true);

        pass("Vehicle availability restored after cancellation");

        console.log(
            `\nSUCCESS: ${passed} Booking API integration checks passed`
        );

    } finally {
        try {
            if (
                mongoose.connection.readyState === 1 &&
                mongoose.connection.name === dbName &&
                dbName.startsWith("autorent_booking_api_test_")
            ) {
                await mongoose.connection.dropDatabase();
                console.log("Temporary API test database removed");
            }
        } finally {
            await mongoose.disconnect();
        }
    }
}

run().catch(error => {
    console.error("API INTEGRATION TEST FAILED:", error);
    process.exitCode = 1;
});
