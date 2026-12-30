const express = require("express");
const request = require("supertest");

jest.mock("../models/Booking", () => ({
    create: jest.fn()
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
    createBooking
} = require("../controllers/bookingController");

const customerId = "507f1f77bcf86cd799439011";
const vehicleId = "507f1f77bcf86cd799439012";

function futureDate(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

const validBody = {
    vehicleId,
    startDate: futureDate(30),
    endDate: futureDate(33)
};

describe("Booking Creation Controller", () => {
    let app;
    let authenticatedUser;

    beforeEach(() => {
        jest.resetAllMocks();

        authenticatedUser = {
            _id: customerId,
            role: "Customer"
        };

        app = express();
        app.use(express.json());

        // Test-only authentication context
        app.post("/api/bookings", (req, res) => {
            req.user = authenticatedUser;
            return createBooking(req, res);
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

        Booking.create.mockImplementation(async (data) => ({
            _id: "507f1f77bcf86cd799439013",
            ...data
        }));

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("creates a valid pending booking", async () => {
        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Pending");
        expect(response.body.data.customerId).toBe(customerId);
        expect(response.body.data.totalAmount).toBe(15000);

        expect(Booking.create).toHaveBeenCalledWith({
            customerId,
            vehicleId,
            startDate: new Date(validBody.startDate),
            endDate: new Date(validBody.endDate),
            dailyRateSnapshot: 5000,
            totalAmount: 15000,
            status: "Pending"
        });
    });

    test("rejects unauthenticated requests", async () => {
        authenticatedUser = undefined;

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(401);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects invalid authenticated user ID", async () => {
        authenticatedUser._id = "invalid-id";

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(401);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test.each(["Admin", "Staff"])(
        "rejects booking creation by %s",
        async (role) => {
            authenticatedUser.role = role;

            const response = await request(app)
                .post("/api/bookings")
                .send(validBody);

            expect(response.status).toBe(403);
            expect(Booking.create).not.toHaveBeenCalled();
        }
    );

    test("rejects invalid vehicle ID", async () => {
        const response = await request(app)
            .post("/api/bookings")
            .send({
                ...validBody,
                vehicleId: "invalid-id"
            });

        expect(response.status).toBe(400);
        expect(checkVehicleAvailability).not.toHaveBeenCalled();
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects reversed booking dates", async () => {
        const response = await request(app)
            .post("/api/bookings")
            .send({
                ...validBody,
                startDate: validBody.endDate,
                endDate: validBody.startDate
            });

        expect(response.status).toBe(400);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test.each([
        ["customerId", "507f1f77bcf86cd799439099"],
        ["dailyRateSnapshot", 1],
        ["totalAmount", 1],
        ["status", "Approved"]
    ])("rejects client-controlled %s", async (field, value) => {
        const response = await request(app)
            .post("/api/bookings")
            .send({
                ...validBody,
                [field]: value
            });

        expect(response.status).toBe(400);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("returns 404 when vehicle is missing", async () => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason: "Vehicle not found"
        });

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(404);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test.each([
        "Vehicle is not available",
        "Vehicle has a conflicting booking",
        "Vehicle has conflicting maintenance",
        "Vehicle has an active rental"
    ])("rejects conflict: %s", async (reason) => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason
        });

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(409);
        expect(response.body.message).toBe(reason);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("calculates decimal prices accurately", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 1250.25
        });

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(201);
        expect(response.body.data.totalAmount).toBe(3750.75);
    });

    test("rejects invalid vehicle price", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 0
        });

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(500);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects vehicle removed after availability check", async () => {
        Vehicle.findById.mockResolvedValue(null);

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(404);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects changed vehicle status", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Maintenance",
            dailyRate: 5000
        });

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(409);
        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("handles database failures safely", async () => {
        Booking.create.mockRejectedValue(
            new Error("Database connection failed")
        );

        const response = await request(app)
            .post("/api/bookings")
            .send(validBody);

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Failed to create booking"
        );
    });
});
