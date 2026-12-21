const mongoose = require("mongoose");
const Payment = require("../models/Payment");

describe("Payment Model Validation", () => {

    const validPayment = {
        bookingId: new mongoose.Types.ObjectId(),
        amount: 500000,
        paymentType: "Advance",
        method: "Cash",
        reference: "PAY001"
    };

    test("Should accept a valid payment", async () => {
        const payment = new Payment(validPayment);

        await expect(payment.validate()).resolves.toBeUndefined();
        expect(payment.status).toBe("Pending");
    });

    test("Should reject negative amounts", async () => {
        const payment = new Payment({
            ...validPayment,
            amount: -100
        });

        await expect(payment.validate())
            .rejects.toHaveProperty("errors.amount");
    });

    test("Should reject zero amounts", async () => {
        const payment = new Payment({
            ...validPayment,
            amount: 0
        });

        await expect(payment.validate())
            .rejects.toHaveProperty("errors.amount");
    });

    test("Should reject invalid payment methods", async () => {
        const payment = new Payment({
            ...validPayment,
            method: "Invalid"
        });

        await expect(payment.validate())
            .rejects.toHaveProperty("errors.method");
    });

    test("Should require a booking ID", async () => {
        const payment = new Payment({
            ...validPayment,
            bookingId: undefined
        });

        await expect(payment.validate())
            .rejects.toHaveProperty("errors.bookingId");
    });

    test("Should require a void reason", async () => {
        const payment = new Payment({
            ...validPayment,
            status: "Voided"
        });

        await expect(payment.validate())
            .rejects.toHaveProperty("errors.voidReason");
    });

});