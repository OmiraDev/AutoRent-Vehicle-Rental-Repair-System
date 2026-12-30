const express = require("express");
const request = require("supertest");

jest.mock("../models/Booking", () => ({
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn()
}));

jest.mock("../models/Vehicle", () => ({
    findById: jest.fn()
}));

jest.mock("../models/Rental", () => ({
    exists: jest.fn()
}));

jest.mock("../models/Payment", () => ({
    exists: jest.fn()
}));

jest.mock("../services/bookingAvailabilityService", () => ({
    checkVehicleAvailability: jest.fn()
}));

const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const {
    updateBookingDates
} = require("../controllers/bookingController");

const customerId = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";
const vehicleId = "507f1f77bcf86cd799439013";

function futureDate(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

const validBody = {
    startDate: futureDate(40),
    endDate: futureDate(44)
};

const endpoint = `/api/bookings/${bookingId}`;

describe("Booking Update Controller", () => {
    let app;
    let authenticatedUser;
    let booking;

    beforeEach(() => {
        jest.resetAllMocks();

        authenticatedUser = {
            _id: customerId,
            role: "Customer"
        };

        booking = {
            _id: bookingId,
            customerId,
            vehicleId,
            startDate: new Date(futureDate(30)),
            endDate: new Date(futureDate(33)),
            totalAmount: 15000,
            status: "Pending",
            updatedAt: new Date(),
            validate: jest.fn().mockResolvedValue(undefined)
        };

        app = express();
        app.use(express.json());

        // Test-only authentication context
        app.patch("/api/bookings/:id", (req, res) => {
            req.user = authenticatedUser;
            return updateBookingDates(req, res);
        });

        Booking.findOne.mockResolvedValue(booking);

        Booking.findOneAndUpdate.mockImplementation(
            async (filter, update) => ({
                ...booking,
                ...update.$set
            })
        );

        Rental.exists.mockResolvedValue(null);
        Payment.exists.mockResolvedValue(null);

        Vehicle.findById.mockResolvedValue({
            _id: vehicleId,
            dailyRate: 5000,
            status: "Available"
        });

        checkVehicleAvailability.mockResolvedValue({
            available: true
        });

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("updates pending booking dates and recalculates cost", async () => {
        const originalStart = booking.startDate;
        const originalEnd = booking.endDate;
        const originalUpdatedAt = booking.updatedAt;

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.totalAmount).toBe(20000);
        expect(response.body.data.status).toBe("Pending");

        expect(booking.validate).toHaveBeenCalled();

        expect(Booking.findOne).toHaveBeenCalledWith({
            _id: bookingId,
            customerId
        });

        expect(Booking.findOneAndUpdate).toHaveBeenCalledWith(
            {
                _id: bookingId,
                customerId,
                vehicleId,
                status: "Pending",
                startDate: originalStart,
                endDate: originalEnd,
                dailyRateSnapshot: { $exists: false },
                totalAmount: 15000,
                updatedAt: originalUpdatedAt
            },
            {
                $set: {
                    startDate: new Date(validBody.startDate),
                    endDate: new Date(validBody.endDate),
                    dailyRateSnapshot: 5000,
                    totalAmount: 20000
                }
            },
            {
                returnDocument: "after"
            }
        );
    });

    test("rejects unauthenticated requests", async () => {
        authenticatedUser = undefined;

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(401);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test.each(["Admin", "Staff"])(
        "rejects date changes by %s",
        async (role) => {
            authenticatedUser.role = role;

            const response = await request(app)
                .patch(endpoint)
                .send(validBody);

            expect(response.status).toBe(403);
            expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    test("rejects invalid booking ID", async () => {
        const response = await request(app)
            .patch("/api/bookings/invalid-id")
            .send(validBody);

        expect(response.status).toBe(400);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test.each([
        ["dailyRateSnapshot", 1],
        ["totalAmount", 1],
        ["status", "Approved"],
        ["customerId", "507f1f77bcf86cd799439099"]
    ])("rejects manipulation of %s", async (field, value) => {
        const response = await request(app)
            .patch(endpoint)
            .send({
                ...validBody,
                [field]: value
            });

        expect(response.status).toBe(400);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects incomplete date updates", async () => {
        const response = await request(app)
            .patch(endpoint)
            .send({
                startDate: validBody.startDate
            });

        expect(response.status).toBe(400);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects another customer's booking", async () => {
        authenticatedUser._id = "507f1f77bcf86cd799439099";

        Booking.findOne.mockImplementation(async (filter) => {
            return filter.customerId === booking.customerId
                ? booking
                : null;
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(404);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test.each(["Approved", "Rejected", "Cancelled"])(
        "rejects updating a %s booking",
        async (status) => {
            booking.status = status;

            const response = await request(app)
                .patch(endpoint)
                .send(validBody);

            expect(response.status).toBe(409);
            expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    test("rejects reversed dates", async () => {
        const response = await request(app)
            .patch(endpoint)
            .send({
                startDate: validBody.endDate,
                endDate: validBody.startDate
            });

        expect(response.status).toBe(400);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects bookings with linked rental records", async () => {
        Rental.exists.mockResolvedValue({
            _id: "rental"
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects bookings with linked payment records", async () => {
        Payment.exists.mockResolvedValue({
            _id: "payment"
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects conflicting vehicle availability", async () => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason: "Vehicle has a conflicting booking"
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects missing vehicle", async () => {
        Vehicle.findById.mockResolvedValue(null);

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(404);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects changed vehicle status", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Maintenance",
            dailyRate: 5000
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("reprices an existing booking snapshot using the current vehicle rate", async () => {
        booking.dailyRateSnapshot = 5000;

        Vehicle.findById.mockResolvedValue({
            _id: vehicleId,
            status: "Available",
            dailyRate: 6000
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(200);
        expect(response.body.data.dailyRateSnapshot).toBe(6000);
        expect(response.body.data.totalAmount).toBe(24000);

        expect(Booking.findOneAndUpdate).toHaveBeenCalledWith(
            expect.objectContaining({
                dailyRateSnapshot: 5000,
                totalAmount: 15000,
                status: "Pending"
            }),
            {
                $set: {
                    startDate: new Date(validBody.startDate),
                    endDate: new Date(validBody.endDate),
                    dailyRateSnapshot: 6000,
                    totalAmount: 24000
                }
            },
            { returnDocument: "after" }
        );
    });

    test("recalculates decimal prices correctly", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 1250.25
        });

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(200);
        expect(response.body.data.totalAmount).toBe(5001);
    });

    test("rejects concurrent booking modification", async () => {
        Booking.findOneAndUpdate.mockResolvedValue(null);

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(409);
        expect(response.body.message).toBe(
            "Booking changed. Please refresh and try again"
        );
    });

    test("handles database errors safely", async () => {
        Booking.findOne.mockRejectedValue(
            new Error("Database connection failed")
        );

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(500);
        expect(response.body.message).toBe(
            "Failed to update booking"
        );
    });

    test("does not write when document validation fails", async () => {
        booking.validate.mockRejectedValue(
            new Error("Validation failed")
        );

        const response = await request(app)
            .patch(endpoint)
            .send(validBody);

        expect(response.status).toBe(500);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });
});
