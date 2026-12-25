const express = require("express");
const request = require("supertest");

const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const routes = require("../routes/paymentRoutes");

const bookingId = "507f1f77bcf86cd799439011";
const customerId = "507f1f77bcf86cd799439012";

const endpoint = "/api/payments/dashboard";

function createApp(user) {
    const app = express();

    app.use(express.json());

    app.use((req, res, next) => {
        req.user = user;
        next();
    });

    app.use("/api/payments", routes);

    return app;
}

function query(data) {
    return {
        select() {
            return this;
        },
        populate() {
            return this;
        },
        sort() {
            return this;
        },
        lean: async () => data
    };
}

beforeEach(() => {
    jest.spyOn(Booking, "find").mockReturnValue(
        query([
            {
                _id: bookingId,
                customerId,
                totalAmount: 10000,
                status: "Approved",
                vehicleId: {
                    brand: "Toyota",
                    model: "Aqua",
                    registrationNumber: "TEST-001"
                }
            }
        ])
    );

    jest.spyOn(Rental, "find").mockReturnValue(
        query([
            {
                bookingId,
                status: "Completed",
                lateFee: 500
            }
        ])
    );

    jest.spyOn(Payment, "find").mockReturnValue(
        query([
            {
                _id: "507f1f77bcf86cd799439013",
                bookingId,
                amount: 200000,
                status: "Recorded",
                method: "Cash",
                paymentType: "Advance",
                reference: "TEST-PAY",
                voidReason: "Internal information"
            }
        ])
    );
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("Admin can access payment dashboard", async () => {
    const res = await request(
        createApp({ role: "Admin" })
    ).get(endpoint);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
});

test("Staff can access payment dashboard", async () => {
    const res = await request(
        createApp({ role: "Staff" })
    ).get(endpoint);

    expect(res.status).toBe(200);
});

test("Reject unauthenticated users", async () => {
    const res = await request(
        createApp(null)
    ).get(endpoint);

    expect(res.status).toBe(401);
    expect(Booking.find).not.toHaveBeenCalled();
});

test("Reject invalid roles", async () => {
    const res = await request(
        createApp({ role: "Unknown" })
    ).get(endpoint);

    expect(res.status).toBe(403);
});

test("Only retrieve approved bookings", async () => {
    await request(
        createApp({ role: "Admin" })
    ).get(endpoint);

    expect(Booking.find).toHaveBeenCalledWith({
        status: "Approved"
    });
});

test("Restrict customer bookings to owner", async () => {
    const res = await request(
        createApp({
            role: "Customer",
            id: customerId
        })
    ).get(endpoint);

    expect(res.status).toBe(200);

    expect(Booking.find).toHaveBeenCalledWith({
        status: "Approved",
        customerId
    });

    expect(Payment.find).toHaveBeenCalledWith({
        bookingId: { $in: [bookingId] }
    });
});

test("Reject customer without identity", async () => {
    const res = await request(
        createApp({ role: "Customer" })
    ).get(endpoint);

    expect(res.status).toBe(403);
});

test("Hide internal void reason from customer", async () => {
    const res = await request(
        createApp({
            role: "Customer",
            id: customerId
        })
    ).get(endpoint);

    expect(res.body.records[0])
        .not.toHaveProperty("voidReason");
});

test("Return currency in integer cents", async () => {
    const res = await request(
        createApp({ role: "Admin" })
    ).get(endpoint);

    expect(res.body.currency).toBe("LKR");
    expect(res.body.unit).toBe("cents");
    expect(res.body.bookings[0].rental).toBe(1000000);
    expect(res.body.bookings[0].late).toBe(50000);
    expect(res.body.records[0].amount).toBe(200000);
});

test("Ignore late fees for active rentals", async () => {
    Rental.find.mockReturnValue(
        query([
            {
                bookingId,
                status: "Active",
                lateFee: 500
            }
        ])
    );

    const res = await request(
        createApp({ role: "Admin" })
    ).get(endpoint);

    expect(res.body.bookings[0].late).toBe(0);
    expect(res.body.bookings[0].rentalStatus)
        .toBe("Active");
});

test("Handle database errors safely", async () => {
    Booking.find.mockImplementation(() => {
        throw new Error("Database unavailable");
    });

    const res = await request(
        createApp({ role: "Admin" })
    ).get(endpoint);

    expect(res.status).toBe(500);

    expect(res.body.message)
        .toBe("Failed to load payment dashboard");
});