const express = require("express");
const request = require("supertest");

jest.mock("../controllers/bookingController", () => ({
    createBooking: jest.fn(),
    updateBookingDates: jest.fn(),
    getBookingAvailability: jest.fn()
}));

jest.mock("../controllers/bookingReadController", () => ({
    getBookings: jest.fn(),
    getBookingById: jest.fn()
}));

jest.mock("../controllers/bookingStatusController", () => ({
    updateBookingStatus: jest.fn()
}));

jest.mock("../controllers/bookingDeleteController", () => ({
    deleteBooking: jest.fn()
}));

const {
    createBooking,
    updateBookingDates,
    getBookingAvailability
} = require("../controllers/bookingController");

const {
    getBookings,
    getBookingById
} = require("../controllers/bookingReadController");

const {
    updateBookingStatus
} = require("../controllers/bookingStatusController");

const {
    deleteBooking
} = require("../controllers/bookingDeleteController");

const {
    createBookingRouter
} = require("../routes/bookingRoutes");

const userId = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";

const routeCases = [
    [
        "get",
        "/api/bookings/availability",
        getBookingAvailability,
        "getBookingAvailability"
    ],
    [
        "post",
        "/api/bookings",
        createBooking,
        "createBooking"
    ],
    [
        "get",
        "/api/bookings",
        getBookings,
        "getBookings"
    ],
    [
        "get",
        `/api/bookings/${bookingId}`,
        getBookingById,
        "getBookingById"
    ],
    [
        "patch",
        `/api/bookings/${bookingId}`,
        updateBookingDates,
        "updateBookingDates"
    ],
    [
        "patch",
        `/api/bookings/${bookingId}/status`,
        updateBookingStatus,
        "updateBookingStatus"
    ],
    [
        "delete",
        `/api/bookings/${bookingId}`,
        deleteBooking,
        "deleteBooking"
    ]
];

describe("Booking API Router", () => {
    let app;
    let protect;
    let authenticated;

    beforeEach(() => {
        jest.resetAllMocks();

        authenticated = true;

        // Test-only authentication middleware
        protect = jest.fn((req, res, next) => {
            if (!authenticated) {
                return res.status(401).json({
                    message: "Authentication required"
                });
            }

            req.user = {
                _id: userId,
                role: "Customer"
            };

            next();
        });

        for (const [, , handler, name] of routeCases) {
            handler.mockImplementation((req, res) => {
                return res.status(200).json({
                    handler: name,
                    userId: req.user?._id,
                    bookingId: req.params.id ?? null
                });
            });
        }

        app = express();
        app.use(express.json());

        app.use(
            "/api/bookings",
            createBookingRouter(protect)
        );
    });

    test("rejects missing authentication middleware", () => {
        expect(() => createBookingRouter()).toThrow(
            "Booking routes require authentication middleware"
        );
    });

    test.each([null, {}])(
        "rejects invalid authentication middleware %#",
        (middleware) => {
            expect(
                () => createBookingRouter(middleware)
            ).toThrow();
        }
    );

    test.each(routeCases)(
        "%s %s calls the correct authenticated controller",
        async (method, path, handler, name) => {
            const response = await request(app)[method](path);

            expect(response.status).toBe(200);
            expect(response.body.handler).toBe(name);
            expect(response.body.userId).toBe(userId);

            expect(protect).toHaveBeenCalledTimes(1);
            expect(handler).toHaveBeenCalledTimes(1);

            expect(
                protect.mock.invocationCallOrder[0]
            ).toBeLessThan(
                handler.mock.invocationCallOrder[0]
            );

            if (path.includes(bookingId)) {
                expect(response.body.bookingId).toBe(bookingId);
            }
        }
    );

    test.each(routeCases)(
        "%s %s blocks unauthenticated requests",
        async (method, path, handler) => {
            authenticated = false;

            const response = await request(app)[method](path);

            expect(response.status).toBe(401);
            expect(protect).toHaveBeenCalledTimes(1);
            expect(handler).not.toHaveBeenCalled();
        }
    );
});
