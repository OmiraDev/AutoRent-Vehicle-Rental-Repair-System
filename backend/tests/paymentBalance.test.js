const express = require("express");
const request = require("supertest");
const paymentRoutes = require("../routes/paymentRoutes");
const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");

const bookingId = "507f1f77bcf86cd799439012";

function createTestApp(user) {
    const app = express();

    app.use(express.json());

    app.use((req, res, next) => {
        req.user = user;
        next();
    });

    app.use("/api/payments", paymentRoutes);

    return app;
}

describe("Payment Balance API Tests", () => {

    let app;

    beforeEach(() => {
        app = createTestApp({ role: "Admin" });

        jest.spyOn(Booking, "findById").mockResolvedValue({
            totalAmount: 20000,
            status: "Approved"
        });

        jest.spyOn(Rental, "findOne").mockResolvedValue({
            lateFee: 2000,
            status: "Completed"
        });

        jest.spyOn(Payment, "find").mockResolvedValue([
            { amount: 500000 }
        ]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("Convert fractional LKR charges once and deduct recorded cents", async () => {
        Booking.findById.mockResolvedValue({ status: "Approved", totalAmount: 100.05 });
        Rental.findOne.mockResolvedValue({ status: "Completed", lateFee: 5.25 });
        Payment.find.mockResolvedValue([{ amount: 750 }]);
        const res = await request(app).get(`/api/payments/balance/${bookingId}`);
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            currency: "LKR", totalBill: 105.30, totalPaid: 7.50, remainingBalance: 97.80
        });
    });

    test("Calculate correct remaining balance", async () => {
        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(200);
        expect(res.body.totalBill).toBe(22000);
        expect(res.body.totalPaid).toBe(5000);
        expect(res.body.remainingBalance).toBe(17000);
        expect(res.body.paymentStatus).toBe("Partially Paid");
    });

    test("Return fully paid status", async () => {
        Payment.find.mockResolvedValue([
            { amount: 2200000 }
        ]);

        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(200);
        expect(res.body.remainingBalance).toBe(0);
        expect(res.body.paymentStatus).toBe("Fully Paid");
    });

    test("Return unpaid status", async () => {
        Payment.find.mockResolvedValue([]);

        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(200);
        expect(res.body.paymentStatus).toBe("Unpaid");
    });

    test("Calculate balance without late fee", async () => {
        Rental.findOne.mockResolvedValue(null);

        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(200);
        expect(res.body.remainingBalance).toBe(15000);
    });

    test("Reject invalid booking ID", async () => {
        const res = await request(app)
            .get("/api/payments/balance/invalid");

        expect(res.status).toBe(400);
    });

    test("Reject missing booking", async () => {
        Booking.findById.mockResolvedValue(null);

        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(404);
    });

    test("Reject unauthorized user", async () => {
        const res = await request(createTestApp(null))
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(401);
    });

    test("Reject customer access", async () => {
        const customerApp = createTestApp({
            role: "Customer"
        });

        const res = await request(customerApp)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(403);
    });

    test("Detect recorded overpayment", async () => {
        Payment.find.mockResolvedValue([
            { amount: 2500000 }
        ]);

        const res = await request(app)
            .get(`/api/payments/balance/${bookingId}`);

        expect(res.status).toBe(409);
    });

});