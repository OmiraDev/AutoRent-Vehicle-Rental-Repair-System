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
    findOneAndUpdate: jest.fn()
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
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const {
    updateBookingStatus
} = require("../controllers/bookingStatusController");

const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

const customerId = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";
const vehicleId = "507f1f77bcf86cd799439013";
const staffId = "507f1f77bcf86cd799439014";

function dateAfter(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return new Date(
        date.toISOString().slice(0, 10)
    );
}

const endpoint = `/api/bookings/${bookingId}/status`;

describe("Booking Status Controller", () => {
    let app;
    let authenticatedUser;
    let booking;

    beforeEach(() => {
        jest.resetAllMocks();
        withDatabaseBookingLock.mockImplementation((id, operation) => operation());

        authenticatedUser = {
            _id: staffId,
            role: "Staff"
        };

        booking = {
            _id: bookingId,
            customerId,
            vehicleId,
            startDate: dateAfter(30),
            endDate: dateAfter(33),
            totalAmount: 15000,
            status: "Pending",
            updatedAt: new Date()
        };

        app = express();
        app.use(express.json());

        app.patch("/api/bookings/:id/status", (req, res) => {
            req.user = authenticatedUser;
            return updateBookingStatus(req, res);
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

        checkVehicleAvailability.mockResolvedValue({
            available: true
        });

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("rejects busy database lock without changing status", async () => {
        const error = new Error("Vehicle lock busy");
        error.code = "BOOKING_LOCK_BUSY";

        withDatabaseBookingLock.mockRejectedValueOnce(error);

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(503);
        expect(response.body.success).toBe(false);

        expect(Booking.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });

    test("handles lock release failure before sending response", async () => {
        withDatabaseBookingLock.mockImplementationOnce(
            async (id, operation) => {
                await operation();
                throw new Error("Lock release failed");
            }
        );

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);

        expect(Booking.findOneAndUpdate)
            .toHaveBeenCalledTimes(1);
    });

    test("staff approves a pending booking", async () => {
        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe("Approved");

        expect(checkVehicleAvailability).toHaveBeenCalledWith(
            vehicleId,
            booking.startDate,
            booking.endDate
        );

        expect(Booking.findOneAndUpdate).toHaveBeenCalledWith(
            {
                _id: bookingId,
                vehicleId,
                status: "Pending",
                startDate: booking.startDate,
                endDate: booking.endDate,
                totalAmount: 15000,
                updatedAt: booking.updatedAt
            },
            {
                $set: {
                    status: "Approved"
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );
    });

    test("admin rejects a pending booking", async () => {
        authenticatedUser.role = "Admin";

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Rejected" });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe("Rejected");
    });

    test("customer cancels own pending booking", async () => {
        authenticatedUser = {
            _id: customerId,
            role: "Customer"
        };

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Cancelled" });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe("Cancelled");

        expect(Booking.findOne).toHaveBeenCalledWith({
            _id: bookingId,
            customerId
        });
    });

    test("allows eligible approved booking cancellation", async () => {
        booking.status = "Approved";

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Cancelled" });

        expect(response.status).toBe(200);
        expect(response.body.data.status).toBe("Cancelled");
    });

    test.each(["Approved", "Rejected"])(
        "customer cannot set status to %s",
        async (status) => {
            authenticatedUser.role = "Customer";

            const response = await request(app)
                .patch(endpoint)
                .send({ status });

            expect(response.status).toBe(403);
            expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    test("rejects unauthenticated status changes", async () => {
        authenticatedUser = undefined;

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(401);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test("rejects unknown role", async () => {
        authenticatedUser.role = "Unknown";

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(403);
    });

    test("rejects invalid booking ID", async () => {
        const response = await request(app)
            .patch("/api/bookings/invalid-id/status")
            .send({ status: "Approved" });

        expect(response.status).toBe(400);
    });

    test.each([
        { status: "Pending" },
        { status: "Unknown" },
        { status: "Approved", totalAmount: 1 }
    ])("rejects invalid status payload %#", async (body) => {
        const response = await request(app)
            .patch(endpoint)
            .send(body);

        expect(response.status).toBe(400);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("customer cannot cancel another customer's booking", async () => {
        authenticatedUser = {
            _id: "507f1f77bcf86cd799439099",
            role: "Customer"
        };

        Booking.findOne.mockImplementation(async (filter) => {
            return filter.customerId === booking.customerId
                ? booking
                : null;
        });

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Cancelled" });

        expect(response.status).toBe(404);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test.each([
        ["Approved", "Rejected"],
        ["Rejected", "Cancelled"],
        ["Cancelled", "Approved"]
    ])(
        "rejects transition from %s to %s",
        async (current, next) => {
            booking.status = current;

            const response = await request(app)
                .patch(endpoint)
                .send({ status: next });

            expect(response.status).toBe(409);
            expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    test("blocks status changes with linked rental", async () => {
        Rental.exists.mockResolvedValue({ _id: "rental" });

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Cancelled" });

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("blocks status changes with linked payment", async () => {
        Payment.exists.mockResolvedValue({ _id: "payment" });

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Cancelled" });

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects approval when vehicle is unavailable", async () => {
        checkVehicleAvailability.mockResolvedValue({
            available: false,
            reason: "Vehicle has a conflicting booking"
        });

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(409);
        expect(Booking.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("rejects approval for past dates", async () => {
        booking.startDate = dateAfter(-10);
        booking.endDate = dateAfter(-7);

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(409);
        expect(checkVehicleAvailability).not.toHaveBeenCalled();
    });

    test("rejects concurrent booking status modification", async () => {
        Booking.findOneAndUpdate.mockResolvedValue(null);

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(409);
    });

    test("handles database failures safely", async () => {
        Booking.findOne.mockRejectedValue(
            new Error("Database read failed")
        );

        const response = await request(app)
            .patch(endpoint)
            .send({ status: "Approved" });

        expect(response.status).toBe(500);
        expect(response.body.message).toBe(
            "Failed to update booking status"
        );
    });

    test("allows only one of two overlapping simulated approvals", async () => {
        const secondId = "507f1f77bcf86cd799439015";

        const records = new Map([
            [bookingId, { ...booking }],
            [secondId, { ...booking, _id: secondId }]
        ]);

        Booking.findOne.mockImplementation(async (filter) => {
            const record = records.get(filter._id);
            return record ? { ...record } : null;
        });

        checkVehicleAvailability.mockImplementation(async () => {
            const conflict = [...records.values()].some(
                record => record.status === "Approved"
            );

            return {
                available: !conflict,
                reason: conflict
                    ? "Vehicle has a conflicting booking"
                    : "Vehicle is available"
            };
        });

        Booking.findOneAndUpdate.mockImplementation(
            async (filter, update) => {
                await new Promise(resolve => setImmediate(resolve));

                const record = records.get(filter._id);

                if (!record || record.status !== filter.status) {
                    return null;
                }

                const updated = {
                    ...record,
                    ...update.$set
                };

                records.set(filter._id, updated);

                return updated;
            }
        );

        const responses = await Promise.all([
            request(app)
                .patch(endpoint)
                .send({ status: "Approved" }),

            request(app)
                .patch(`/api/bookings/${secondId}/status`)
                .send({ status: "Approved" })
        ]);

        expect(
            responses.map(response => response.status).sort()
        ).toEqual([200, 409]);

        expect(
            [...records.values()].filter(
                record => record.status === "Approved"
            )
        ).toHaveLength(1);
    });
});

describe("Vehicle Booking Lock", () => {
    beforeEach(() => {
        withDatabaseBookingLock.mockImplementation((id, operation) => operation());
    });
    test("serializes same-vehicle operations and releases after failure", async () => {
        const events = [];
        let releaseFirst;

        const gate = new Promise(resolve => {
            releaseFirst = resolve;
        });

        const first = withVehicleBookingLock("vehicle-a", async () => {
            events.push("first-start");
            await gate;
            events.push("first-end");

            throw new Error("Operation failed");
        });

        const rejected = expect(first).rejects.toThrow(
            "Operation failed"
        );

        const second = withVehicleBookingLock("vehicle-a", async () => {
            events.push("second-start");
        });

        await new Promise(resolve => setImmediate(resolve));

        const beforeRelease = [...events];

        releaseFirst();

        await Promise.all([rejected, second]);

        expect(beforeRelease).toEqual(["first-start"]);

        expect(events).toEqual([
            "first-start",
            "first-end",
            "second-start"
        ]);
    });

    test("different vehicles can be processed independently", async () => {
        let releaseFirst;

        const gate = new Promise(resolve => {
            releaseFirst = resolve;
        });

        const first = withVehicleBookingLock(
            "vehicle-a",
            async () => {
                await gate;
            }
        );

        let secondFinished = false;

        const second = withVehicleBookingLock(
            "vehicle-b",
            async () => {
                secondFinished = true;
            }
        );

        await new Promise(resolve => setImmediate(resolve));

        const completedIndependently = secondFinished;

        releaseFirst();

        await Promise.all([first, second]);

        expect(completedIndependently).toBe(true);
    });
});
