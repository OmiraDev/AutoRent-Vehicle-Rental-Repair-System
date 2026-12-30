const express = require("express");
const request = require("supertest");

jest.mock("../models/Booking", () => ({
    create: jest.fn(),
    findOneAndUpdate: jest.fn()
}));

jest.mock("../models/Vehicle", () => ({
    findById: jest.fn()
}));

jest.mock("../services/bookingAvailabilityService", () => ({
    checkVehicleAvailability: jest.fn()
}));

const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const {
    getBookingAvailability
} = require("../controllers/bookingController");

const userId = "507f1f77bcf86cd799439011";
const vehicleId = "507f1f77bcf86cd799439012";

function futureDate(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

const validQuery = {
    vehicleId,
    startDate: futureDate(30),
    endDate: futureDate(33)
};

describe("Booking Availability Controller", () => {
    let app;
    let authenticatedUser;

    beforeEach(() => {
        jest.resetAllMocks();

        authenticatedUser = {
            _id: userId,
            role: "Customer"
        };

        app = express();

        // Authentication context for isolated tests only
        app.get("/api/bookings/availability", (req, res) => {
            req.user = authenticatedUser;
            return getBookingAvailability(req, res);
        });

        checkVehicleAvailability.mockResolvedValue({
            available: true,
            reason: "Vehicle is available"
        });

        Vehicle.findById.mockResolvedValue({
            _id: vehicleId,
            status: "Available",
            dailyRate: 5000
        });

        jest.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    afterEach(() => {
        expect(Booking.create).not.toHaveBeenCalled();
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();

        jest.restoreAllMocks();
    });

    function checkAvailability(query = validQuery) {
        return request(app)
            .get("/api/bookings/availability")
            .query(query);
    }

    test.each(["Customer", "Staff", "Admin"])(
        "returns accurate price estimate for %s",
        async (role) => {
            authenticatedUser.role = role;

            const response = await checkAvailability();

            expect(response.status).toBe(200);

            expect(response.body.data).toEqual({
                available: true,
                reason: "Vehicle is available",
                vehicleId,
                startDate: validQuery.startDate,
                endDate: validQuery.endDate,
                durationDays: 3,
                dailyRate: 5000,
                estimatedCost: 15000,
                currency: "LKR"
            });

            expect(response.body.success).toBe(true);

            expect(checkVehicleAvailability)
                .toHaveBeenCalledWith(
                    vehicleId,
                    new Date(validQuery.startDate),
                    new Date(validQuery.endDate)
                );

            expect(Vehicle.findById)
                .toHaveBeenCalledWith(vehicleId);
        }
    );

    test("calculates decimal daily rates accurately", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 1250.25
        });

        const response = await checkAvailability();

        expect(response.status).toBe(200);
        expect(response.body.data.estimatedCost).toBe(3750.75);
    });

    test("rejects unauthenticated requests", async () => {
        authenticatedUser = undefined;

        const response = await checkAvailability();

        expect(response.status).toBe(401);

        expect(checkVehicleAvailability)
            .not.toHaveBeenCalled();
    });

    test("rejects invalid authenticated user ID", async () => {
        authenticatedUser._id = "invalid-id";

        const response = await checkAvailability();

        expect(response.status).toBe(401);
    });

    test("rejects unauthorized roles", async () => {
        authenticatedUser.role = "Unknown";

        const response = await checkAvailability();

        expect(response.status).toBe(403);
    });

    test.each([
        { ...validQuery, vehicleId: "" },
        { ...validQuery, vehicleId: "invalid-id" },
        { ...validQuery, endDate: "" },
        { ...validQuery, endDate: validQuery.startDate },
        { ...validQuery, endDate: futureDate(29) },
        { ...validQuery, startDate: "invalid-date" },
        { ...validQuery, estimatedCost: "1" }
    ])("rejects invalid query parameters %#", async (query) => {
        const response = await checkAvailability(query);

        expect(response.status).toBe(400);

        expect(checkVehicleAvailability)
            .not.toHaveBeenCalled();
    });

    test.each([
        "Vehicle is not available",
        "Vehicle has a conflicting booking",
        "Vehicle has conflicting maintenance",
        "Vehicle has an active rental"
    ])("returns unavailable for %s", async (reason) => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason
        });

        const response = await checkAvailability();

        expect(response.status).toBe(200);

        expect(response.body.data).toEqual({
            available: false,
            reason
        });

        expect(response.body.success).toBe(true);

        expect(Vehicle.findById)
            .not.toHaveBeenCalled();
    });

    test("returns 404 for missing vehicle", async () => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason: "Vehicle not found"
        });

        const response = await checkAvailability();

        expect(response.status).toBe(404);
    });

    test("handles vehicle removed after availability check", async () => {
        Vehicle.findById.mockResolvedValue(null);

        const response = await checkAvailability();

        expect(response.status).toBe(404);
    });

    test("handles vehicle status changing during availability check", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Maintenance",
            dailyRate: 5000
        });

        const response = await checkAvailability();

        expect(response.status).toBe(200);
        expect(response.body.data.available).toBe(false);
        expect(response.body.data.reason)
            .toBe("Vehicle is not available");
    });

    test("rejects invalid vehicle pricing", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 0
        });

        const response = await checkAvailability();

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
    });

    test("rejects unsafe pricing precision", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 45035996273704.91
        });

        const response = await checkAvailability({
            ...validQuery,
            endDate: futureDate(32)
        });

        expect(response.status).toBe(500);

        expect(console.error).toHaveBeenCalledWith(
            "Booking availability check failed:",
            "Booking price exceeds safe precision"
        );
    });

    test("handles database failures without exposing details", async () => {
        checkVehicleAvailability.mockRejectedValue(
            new Error("Internal database failure")
        );

        const response = await checkAvailability();

        expect(response.status).toBe(500);

        expect(response.body).toEqual({
            success: false,
            message: "Failed to check booking availability"
        });
    });
});
