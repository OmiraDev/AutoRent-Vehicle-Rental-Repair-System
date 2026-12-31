jest.mock("../services/bookingDatabaseLockService", () => ({
    withDatabaseBookingLock: jest.fn()
}));

const {
    withDatabaseBookingLock
} = require("../services/bookingDatabaseLockService");

const express = require("express");
const request = require("supertest");

jest.mock("../models/Booking", () => ({
    findOne: jest.fn(),
    findOneAndDelete: jest.fn()
}));

jest.mock("../models/Rental", () => ({
    exists: jest.fn()
}));

jest.mock("../models/Payment", () => ({
    exists: jest.fn()
}));

const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    deleteBooking
} = require("../controllers/bookingDeleteController");

const customerId = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";
const vehicleId = "507f1f77bcf86cd799439013";

const endpoint = `/api/bookings/${bookingId}`;

describe("Booking Delete Controller", () => {
    let app;
    let authenticatedUser;
    let booking;

    beforeEach(() => {
        jest.resetAllMocks();
        withDatabaseBookingLock.mockImplementation((id, operation) => operation());

        authenticatedUser = {
            _id: customerId,
            role: "Customer"
        };

        booking = {
            _id: bookingId,
            customerId,
            vehicleId,
            startDate: new Date("2030-01-01"),
            endDate: new Date("2030-01-04"),
            totalAmount: 15000,
            status: "Pending",
            updatedAt: new Date()
        };

        app = express();
        app.use(express.json());

        // Test-only authentication context
        app.delete("/api/bookings/:id", (req, res) => {
            req.user = authenticatedUser;
            return deleteBooking(req, res);
        });

        Booking.findOne.mockResolvedValue(booking);
        Booking.findOneAndDelete.mockResolvedValue(booking);

        Rental.exists.mockResolvedValue(null);
        Payment.exists.mockResolvedValue(null);

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("rejects busy database lock without deleting booking", async () => {
        const error = new Error("Vehicle lock busy");
        error.code = "BOOKING_LOCK_BUSY";

        withDatabaseBookingLock.mockRejectedValueOnce(error);

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(503);
        expect(response.body.success).toBe(false);

        expect(Booking.findOneAndDelete)
            .not.toHaveBeenCalled();
    });

    test("handles lock release failure before deletion response", async () => {
        withDatabaseBookingLock.mockImplementationOnce(
            async (id, operation) => {
                await operation();
                throw new Error("Lock release failed");
            }
        );

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);

        expect(Booking.findOneAndDelete)
            .toHaveBeenCalledTimes(1);
    });

    test.each(["Pending", "Cancelled"])(
        "customer deletes own %s booking",
        async (status) => {
            booking.status = status;

            const response = await request(app)
                .delete(endpoint);

            expect(response.status).toBe(204);
            expect(response.text).toBe("");

            expect(Booking.findOne).toHaveBeenCalledWith({
                _id: bookingId,
                customerId
            });

            expect(Booking.findOneAndDelete).toHaveBeenCalledWith({
                _id: bookingId,
                customerId,
                vehicleId,
                status,
                startDate: booking.startDate,
                endDate: booking.endDate,
                totalAmount: 15000,
                updatedAt: booking.updatedAt
            });
        }
    );

    test.each(["Admin", "Staff"])(
        "%s deletes an eligible booking",
        async (role) => {
            authenticatedUser.role = role;

            const response = await request(app)
                .delete(endpoint);

            expect(response.status).toBe(204);

            expect(Booking.findOne).toHaveBeenCalledWith({
                _id: bookingId
            });
        }
    );

    test("rejects unauthenticated deletion", async () => {
        authenticatedUser = undefined;

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(401);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("rejects invalid authenticated user ID", async () => {
        authenticatedUser._id = "invalid-id";

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(401);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test("rejects unauthorized role", async () => {
        authenticatedUser.role = "Unknown";

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(403);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("rejects invalid booking ID", async () => {
        const response = await request(app)
            .delete("/api/bookings/invalid-id");

        expect(response.status).toBe(400);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test("customer cannot delete another customer's booking", async () => {
        authenticatedUser._id = "507f1f77bcf86cd799439099";

        Booking.findOne.mockImplementation(async (filter) => {
            return filter.customerId === booking.customerId
                ? booking
                : null;
        });

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(404);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test.each(["Approved", "Rejected"])(
        "rejects deletion of a %s booking",
        async (status) => {
            booking.status = status;

            const response = await request(app)
                .delete(endpoint);

            expect(response.status).toBe(409);
            expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
        }
    );

    test("blocks deletion when a linked rental exists", async () => {
        Rental.exists.mockResolvedValue({
            _id: "rental"
        });

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("blocks deletion when a linked payment exists", async () => {
        Payment.exists.mockResolvedValue({
            _id: "payment"
        });

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("handles booking removed before deletion", async () => {
        Booking.findOne
            .mockResolvedValueOnce(booking)
            .mockResolvedValueOnce(null);

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(404);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("rejects changed vehicle relationship", async () => {
        Booking.findOne
            .mockResolvedValueOnce(booking)
            .mockResolvedValueOnce({
                ...booking,
                vehicleId: "507f1f77bcf86cd799439098"
            });

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("rejects booking approved before obtaining lock", async () => {
        Booking.findOne
            .mockResolvedValueOnce(booking)
            .mockResolvedValueOnce({
                ...booking,
                status: "Approved"
            });

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(409);
        expect(Booking.findOneAndDelete).not.toHaveBeenCalled();
    });

    test("rejects concurrent booking modification", async () => {
        Booking.findOneAndDelete.mockResolvedValue(null);

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(409);
        expect(response.body.message).toBe(
            "Booking changed. Please refresh and try again"
        );
    });

    test("handles database deletion failure safely", async () => {
        Booking.findOneAndDelete.mockRejectedValue(
            new Error("Database deletion failed")
        );

        const response = await request(app)
            .delete(endpoint);

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Failed to delete booking"
        );
    });
});
