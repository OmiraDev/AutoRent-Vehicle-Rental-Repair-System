const express = require("express");
const request = require("supertest");

jest.mock("../models/Booking", () => ({
    find: jest.fn(),
    findOne: jest.fn()
}));

const Booking = require("../models/Booking");

const {
    getBookings,
    getBookingById
} = require("../controllers/bookingReadController");

const customerId = "507f1f77bcf86cd799439011";
const otherCustomerId = "507f1f77bcf86cd799439012";
const bookingId = "507f1f77bcf86cd799439013";

const booking = {
    _id: bookingId,
    customerId,
    vehicleId: "507f1f77bcf86cd799439014",
    totalAmount: 15000,
    status: "Pending"
};

describe("Booking Read Controller", () => {
    let app;
    let authenticatedUser;
    let listQuery;
    let detailQuery;

    beforeEach(() => {
        jest.resetAllMocks();

        authenticatedUser = {
            _id: customerId,
            role: "Customer"
        };

        app = express();
        app.use(express.json());

        // Test-only authentication context
        app.use((req, res, next) => {
            req.user = authenticatedUser;
            next();
        });

        app.get("/api/bookings", getBookings);
        app.get("/api/bookings/:id", getBookingById);

        listQuery = {
            sort: jest.fn().mockReturnThis(),
            skip: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue([booking])
        };

        detailQuery = {
            lean: jest.fn().mockResolvedValue(booking)
        };

        Booking.find.mockReturnValue(listQuery);
        Booking.findOne.mockReturnValue(detailQuery);

        jest.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("customer retrieves only own bookings", async () => {
        const response = await request(app)
            .get("/api/bookings");

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([booking]);

        expect(Booking.find).toHaveBeenCalledWith({
            customerId
        });
    });

    test.each(["Staff", "Admin"])(
        "%s retrieves all bookings",
        async (role) => {
            authenticatedUser.role = role;

            const response = await request(app)
                .get("/api/bookings");

            expect(response.status).toBe(200);
            expect(Booking.find).toHaveBeenCalledWith({});
        }
    );

    test("returns an empty list when no bookings exist", async () => {
        listQuery.lean.mockResolvedValue([]);

        const response = await request(app)
            .get("/api/bookings");

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual([]);
        expect(response.body.pagination.hasNextPage).toBe(false);
    });

    test("supports booking pagination", async () => {
        listQuery.lean.mockResolvedValue([
            booking,
            {
                ...booking,
                _id: "507f1f77bcf86cd799439015"
            },
            {
                ...booking,
                _id: "507f1f77bcf86cd799439016"
            }
        ]);

        const response = await request(app)
            .get("/api/bookings?page=2&limit=2");

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(2);

        expect(response.body.pagination).toEqual({
            page: 2,
            limit: 2,
            hasNextPage: true
        });

        expect(listQuery.sort).toHaveBeenCalledWith({
            createdAt: -1,
            _id: -1
        });

        expect(listQuery.skip).toHaveBeenCalledWith(2);
        expect(listQuery.limit).toHaveBeenCalledWith(3);
    });

    test.each([
        "page=0",
        "page=-1",
        "page=abc",
        "page=10001",
        "limit=0",
        "limit=101"
    ])("rejects invalid pagination: %s", async (query) => {
        const response = await request(app)
            .get(`/api/bookings?${query}`);

        expect(response.status).toBe(400);
        expect(Booking.find).not.toHaveBeenCalled();
    });

    test.each([
        "/api/bookings",
        `/api/bookings/${bookingId}`
    ])("rejects unauthenticated access to %s", async (path) => {
        authenticatedUser = undefined;

        const response = await request(app).get(path);

        expect(response.status).toBe(401);
        expect(Booking.find).not.toHaveBeenCalled();
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test.each([
        "/api/bookings",
        `/api/bookings/${bookingId}`
    ])("rejects unauthorized role for %s", async (path) => {
        authenticatedUser.role = "Unknown";

        const response = await request(app).get(path);

        expect(response.status).toBe(403);
        expect(Booking.find).not.toHaveBeenCalled();
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test("rejects invalid authenticated user ID", async () => {
        authenticatedUser._id = "invalid-id";

        const response = await request(app)
            .get("/api/bookings");

        expect(response.status).toBe(401);
        expect(Booking.find).not.toHaveBeenCalled();
    });

    test("customer retrieves own booking details", async () => {
        const response = await request(app)
            .get(`/api/bookings/${bookingId}`);

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual(booking);

        expect(Booking.findOne).toHaveBeenCalledWith({
            _id: bookingId,
            customerId
        });
    });

    test.each(["Staff", "Admin"])(
        "%s retrieves individual booking details",
        async (role) => {
            authenticatedUser.role = role;

            const response = await request(app)
                .get(`/api/bookings/${bookingId}`);

            expect(response.status).toBe(200);

            expect(Booking.findOne).toHaveBeenCalledWith({
                _id: bookingId
            });
        }
    );

    test("customer cannot retrieve another customer's booking", async () => {
        authenticatedUser._id = otherCustomerId;

        Booking.findOne.mockImplementation((filter) => ({
            lean: jest.fn().mockResolvedValue(
                filter._id === booking._id &&
                filter.customerId === booking.customerId
                    ? booking
                    : null
            )
        }));

        const response = await request(app)
            .get(`/api/bookings/${bookingId}`);

        expect(response.status).toBe(404);
        expect(response.body.data).toBeUndefined();

        expect(Booking.findOne).toHaveBeenCalledWith({
            _id: bookingId,
            customerId: otherCustomerId
        });
    });

    test("returns 404 when booking does not exist", async () => {
        detailQuery.lean.mockResolvedValue(null);

        const response = await request(app)
            .get(`/api/bookings/${bookingId}`);

        expect(response.status).toBe(404);
    });

    test("rejects invalid booking ID", async () => {
        const response = await request(app)
            .get("/api/bookings/invalid-id");

        expect(response.status).toBe(400);
        expect(Booking.findOne).not.toHaveBeenCalled();
    });

    test("handles booking list database failures safely", async () => {
        listQuery.lean.mockRejectedValue(
            new Error("Database connection failed")
        );

        const response = await request(app)
            .get("/api/bookings");

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Failed to retrieve bookings"
        );
    });

    test("handles booking details database failures safely", async () => {
        detailQuery.lean.mockRejectedValue(
            new Error("Database connection failed")
        );

        const response = await request(app)
            .get(`/api/bookings/${bookingId}`);

        expect(response.status).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Failed to retrieve booking"
        );
    });
});
