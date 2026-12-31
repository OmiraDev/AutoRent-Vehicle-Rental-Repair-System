const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const express = require("express");
const request = require("supertest");

const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Vehicle = require("../models/Vehicle");
const Payment = require("../models/Payment");
const paymentRoutes = require("../routes/paymentRoutes");

// Dedicated temporary database inside Docker Compose.
const dbName = "autorent_payment_it_" +
    randomUUID().replace(/-/g, "");

const base = "/api/payments";

function api(user) {
    const app = express();

    app.use(express.json());

    // Test-only identity fixture. Never mounted in production.
    app.use((req, res, next) => {
        if (user) req.user = user;
        next();
    });

    app.use(base, paymentRoutes);

    return request(app);
}

function passed(name) {
    console.log(`PASS: ${name}`);
}

async function run() {
    try {
        await mongoose.connect(
            "mongodb://mongodb:27017",
            {
                dbName,
                serverSelectionTimeoutMS: 15000
            }
        );

        assert.equal(mongoose.connection.name, dbName);

        await Promise.all([
            Booking.init(),
            Rental.init(),
            Vehicle.init(),
            Payment.init()
        ]);

        const customerId = new mongoose.Types.ObjectId();
        const otherId = new mongoose.Types.ObjectId();

        const staffUser = { role: "Staff" };

        const staff = api(staffUser);
        const admin = api({ role: "Admin" });
        const customer = api({
            role: "Customer",
            _id: customerId
        });

        const otherCustomer = api({
            role: "Customer",
            _id: otherId
        });

        const anonymous = api();

        const startDate = new Date("2026-12-25T08:00:00Z");
        const endDate = new Date("2026-12-27T08:00:00Z");

        const vehicle = await Vehicle.create({
            registrationNumber: "IT-1001",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Hatchback",
            transmission: "Automatic",
            dailyRate: 500,
            mileage: 10000
        });

        const booking = await Booking.create({
            customerId,
            vehicleId: vehicle._id,
            startDate,
            endDate,
            totalAmount: 1000,
            status: "Approved"
        });

        const otherBooking = await Booking.create({
            customerId: otherId,
            vehicleId: vehicle._id,
            startDate,
            endDate,
            totalAmount: 1000,
            status: "Approved"
        });

        const bookingId = String(booking._id);

        const rental = await Rental.create({
            bookingId: booking._id,
            pickupDate: startDate,
            expectedReturnDate: endDate,
            pickupMileage: 10000,
            status: "Active"
        });

        function payload(amount, reference, paymentType = "Advance") {
            return {
                bookingId,
                amount,
                reference,
                paymentType,
                method: "Cash"
            };
        }

        await anonymous.get(`${base}/dashboard`).expect(401);

        await anonymous.post(base)
            .send(payload(10000, "UNAUTH"))
            .expect(401);

        await customer.post(base)
            .send(payload(10000, "CUSTOMER"))
            .expect(403);

        passed("Payment access restrictions");

        await staff.post(base)
            .send(payload(0, "INVALID"))
            .expect(400);

        passed("Invalid payment amount rejected");

        const advance = await staff.post(base)
            .send(payload(30000, "ADV-001"))
            .expect(201);

        const advanceId = advance.body.payment._id;

        assert.equal(advance.body.payment.status, "Pending");

        await staff.get(`${base}/${advanceId}`)
            .expect(200);

        passed("Create and retrieve advance payment");

        const duplicate = await staff.post(base)
            .send(payload(1000, "ADV-001"))
            .expect(409);

        assert.match(
            duplicate.body.message,
            /duplicate/i
        );

        passed("Database unique payment reference");

        const edited = await staff.patch(`${base}/${advanceId}`)
            .send({ amount: 40000 })
            .expect(200);

        assert.equal(edited.body.payment.amount, 40000);

        passed("Edit pending payment");

        const confirmed = await staff.patch(
            `${base}/${advanceId}/confirm`
        ).expect(200);

        assert.equal(
            confirmed.body.payment.status,
            "Recorded"
        );

        assert.equal(
            confirmed.body.remainingBalanceCents,
            60000
        );

        assert.ok(confirmed.body.payment.paymentDate);

        passed("Confirm advance payment");

        await staff.post(base)
            .send(payload(60001, "OVERPAY"))
            .expect(409);

        passed("Overpayment prevention");

        const attempts = await Promise.all([
            api(staffUser).post(base)
                .send(payload(40000, "RACE-A")),
            api(staffUser).post(base)
                .send(payload(40000, "RACE-B"))
        ]);

        assert.deepEqual(
            attempts.map(result => result.status).sort(),
            [201, 409]
        );

        const pending = await Payment.find({
            bookingId,
            status: "Pending"
        });

        assert.equal(pending.length, 1);
        assert.equal(pending[0].amount, 40000);

        passed("Concurrent draft overpayment prevention");

        const pendingId = String(pending[0]._id);

        await staff.delete(`${base}/${pendingId}`)
            .expect(403);

        await admin.delete(`${base}/${pendingId}`)
            .expect(204);

        assert.equal(
            await Payment.findById(pendingId),
            null
        );

        passed("Admin-only pending payment deletion");

        await staff.post(base)
            .send(payload(60000, "EARLY-FINAL", "Final"))
            .expect(400);

        passed("Early final payment rejected");

        await Rental.updateOne(
            { _id: rental._id },
            {
                $set: {
                    status: "Completed",
                    actualReturnDate: endDate,
                    returnMileage: 10200,
                    lateFee: 100
                }
            }
        );

        const finalPayment = await staff.post(base)
            .send(payload(70000, "FINAL-001", "Final"))
            .expect(201);

        const finalId = finalPayment.body.payment._id;

        const finalConfirmation = await staff.patch(
            `${base}/${finalId}/confirm`
        ).expect(200);

        assert.equal(
            finalConfirmation.body.remainingBalanceCents,
            0
        );

        passed("Completed rental final payment");

        const balance = await staff.get(
            `${base}/balance/${bookingId}`
        ).expect(200);

        assert.equal(balance.body.totalBill, 1100);
        assert.equal(balance.body.totalPaid, 1100);
        assert.equal(balance.body.remainingBalance, 0);

        passed("Correct fully paid booking balance");

        const receipt = await customer.get(
            `${base}/receipt/${bookingId}`
        ).expect(200);

        assert.equal(receipt.body.currency, "LKR");
        assert.equal(receipt.body.unit, "cents");
        assert.equal(receipt.body.booking.startDate, startDate.toISOString());
assert.equal(receipt.body.booking.endDate, endDate.toISOString());
assert.equal(receipt.body.booking.pickupDate, startDate.toISOString());
assert.equal(receipt.body.booking.expectedReturnDate, endDate.toISOString());
assert.equal(receipt.body.booking.actualReturnDate, endDate.toISOString());

        assert.deepEqual(
            receipt.body.totals,
            {
                rental: 100000,
                late: 10000,
                billed: 110000,
                paid: 110000,
                outstanding: 0
            }
        );

        passed("Receipt totals and late fee calculation");

        await otherCustomer.get(
            `${base}/receipt/${bookingId}`
        ).expect(404);

        await anonymous.get(
            `${base}/receipt/${bookingId}`
        ).expect(401);

        passed("Receipt ownership and access protection");

        const dashboard = await customer.get(
            `${base}/dashboard`
        ).expect(200);

        assert.ok(dashboard.body.bookings.some(
            item => item.id === bookingId
        ));

        assert.ok(!dashboard.body.bookings.some(
            item => item.id === String(otherBooking._id)
        ));

        passed("Customer dashboard data isolation");

        await staff.patch(`${base}/${finalId}/void`)
            .send({
                voidReason: "Integration test correction"
            })
            .expect(200);

        const persisted = await Payment.findById(finalId);

        assert.equal(persisted.status, "Voided");

        assert.equal(
            persisted.voidReason,
            "Integration test correction"
        );

        const correctedBalance = await staff.get(
            `${base}/balance/${bookingId}`
        ).expect(200);

        assert.equal(
            correctedBalance.body.remainingBalance,
            700
        );

        passed("Void preserves payment history and restores balance");

        console.log("\nALL MONGODB PAYMENT INTEGRATION TESTS PASSED");

    } finally {
        try {
            if (mongoose.connection.readyState === 1) {
                assert.equal(
                    mongoose.connection.name,
                    dbName
                );

                assert.match(
                    dbName,
                    /^autorent_payment_it_[a-f0-9]{32}$/
                );

                await mongoose.connection.dropDatabase();

                console.log("Temporary test database removed");
            }
        } finally {
            await mongoose.disconnect();
        }
    }
}

run().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
