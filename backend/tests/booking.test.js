const Booking = require("../models/Booking");

describe("Booking Model Validation", () => {

    const validBookingData = {
        customerId: "507f1f77bcf86cd799439011",
        vehicleId: "507f1f77bcf86cd799439012",
        startDate: "2027-01-10",
        endDate: "2027-01-12",
        totalAmount: 10000
    };



    test("should accept valid booking dates", async () => {
        const booking = new Booking(validBookingData);

        await expect(booking.validate())
            .resolves.toBeUndefined();
    });

    test("should reject end date before start date", async () => {
        const booking = new Booking({
            ...validBookingData,
            endDate: "2027-01-09"
        });

        await expect(booking.validate())
            .rejects.toThrow("End date must be after start date");
    });

    test("should reject equal start and end dates", async () => {
        const booking = new Booking({
            ...validBookingData,
            endDate: "2027-01-10"
        });

        await expect(booking.validate())
            .rejects.toThrow("End date must be after start date");
    });

    test("should reject missing start date", async () => {
        const booking = new Booking({
            ...validBookingData,
            startDate: undefined
        });

        await expect(booking.validate())
            .rejects.toHaveProperty("errors.startDate");
    });

    test("should reject missing end date", async () => {
        const booking = new Booking({
            ...validBookingData,
            endDate: undefined
        });

        await expect(booking.validate())
            .rejects.toHaveProperty("errors.endDate");
    });

    test("should reject invalid date format", async () => {
        const booking = new Booking({
            ...validBookingData,
            endDate: "invalid-date"
        });

        await expect(booking.validate())
            .rejects.toHaveProperty("errors.endDate");
    });



    test("should set default booking status to Pending", () => {
        const booking = new Booking(validBookingData);

        expect(booking.status).toBe("Pending");
    });

    test.each(["Approved", "Rejected", "Cancelled"])(
        "should accept %s booking status",
        async (status) => {
            const booking = new Booking({
                ...validBookingData,
                status: status
            });

            await expect(booking.validate())
                .resolves.toBeUndefined();
        }
    );

    test("should reject invalid booking status", async () => {
        const booking = new Booking({
            ...validBookingData,
            status: "Invalid"
        });

        await expect(booking.validate())
            .rejects.toHaveProperty("errors.status");
    });

});