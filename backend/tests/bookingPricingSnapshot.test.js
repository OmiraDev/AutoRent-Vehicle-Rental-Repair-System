const Booking = require("../models/Booking");

describe("Booking Daily Rate Snapshot Validation", () => {
    const validData = {
        customerId: "507f1f77bcf86cd799439011",
        vehicleId: "507f1f77bcf86cd799439012",
        startDate: "2027-01-10",
        endDate: "2027-01-12",
        totalAmount: 10000
    };

    test("accepts a valid daily rate snapshot", async () => {
        const booking = new Booking({
            ...validData,
            dailyRateSnapshot: 5000
        });

        await expect(booking.validate())
            .resolves.toBeUndefined();

        expect(booking.dailyRateSnapshot).toBe(5000);
    });

    test("accepts decimal daily rates", async () => {
        const booking = new Booking({
            ...validData,
            dailyRateSnapshot: 1250.25,
            totalAmount: 2500.50
        });

        await expect(booking.validate())
            .resolves.toBeUndefined();

        expect(booking.dailyRateSnapshot).toBe(1250.25);
    });

    test("supports existing bookings without a rate snapshot", async () => {
        const booking = new Booking(validData);

        await expect(booking.validate())
            .resolves.toBeUndefined();

        expect(booking.dailyRateSnapshot).toBeUndefined();
    });

    test.each([
        0,
        -5000,
        100.123,
        Infinity,
        NaN,
        90071992547410
    ])("rejects an invalid daily rate snapshot: %s", async (rate) => {
        const booking = new Booking({
            ...validData,
            dailyRateSnapshot: rate
        });

        await expect(booking.validate())
            .rejects.toHaveProperty("errors.dailyRateSnapshot");
    });
});
