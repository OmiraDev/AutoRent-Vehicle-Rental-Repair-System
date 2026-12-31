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
                startDate: new Date("2027-01-10"),
                endDate: new Date("2027-01-12"),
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
                lateFee: 500,
                   pickupDate: new Date("2027-01-10"),
                   expectedReturnDate: new Date("2027-01-12"),
                   actualReturnDate: new Date("2027-01-13")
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
        expect(res.body.bookings[0].pickupDate).toBeNull();
expect(res.body.bookings[0].expectedReturnDate).toBeNull();
expect(res.body.bookings[0].actualReturnDate).toBeNull();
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

const receiptEndpoint = `/api/payments/receipt/${bookingId}`;

test("Admin can view receipt with correct totals", async () => {
    const res = await request(createApp({ role: "Admin" }))
        .get(receiptEndpoint);

    expect(res.status).toBe(200);
    expect(res.body.currency).toBe("LKR");
    expect(res.body.unit).toBe("cents");
    expect(res.body.booking).toMatchObject({
    startDate: "2027-01-10T00:00:00.000Z",
    endDate: "2027-01-12T00:00:00.000Z",
    pickupDate: "2027-01-10T00:00:00.000Z",
    expectedReturnDate: "2027-01-12T00:00:00.000Z",
    actualReturnDate: "2027-01-13T00:00:00.000Z"
});

    expect(res.body.totals).toEqual({
        rental: 1000000,
        late: 50000,
        billed: 1050000,
        paid: 200000,
        outstanding: 850000
    });
});

test("Staff can view receipt", async () => {
    await request(createApp({ role: "Staff" }))
        .get(receiptEndpoint)
        .expect(200);
});

test("Customer can access own receipt only", async () => {
    const res = await request(createApp({
        role: "Customer",
        id: customerId
    })).get(receiptEndpoint);

    expect(res.status).toBe(200);

    expect(Booking.find).toHaveBeenCalledWith({
        status: "Approved",
        customerId,
        _id: bookingId
    });

    expect(res.body.records[0]).not.toHaveProperty("voidReason");
});

test("Reject unauthenticated receipt request", async () => {
    await request(createApp(null))
        .get(receiptEndpoint)
        .expect(401);
});

test("Reject unauthorized receipt role", async () => {
    await request(createApp({ role: "Unknown" }))
        .get(receiptEndpoint)
        .expect(403);
});

test("Reject invalid receipt booking ID", async () => {
    await request(createApp({ role: "Admin" }))
        .get("/api/payments/receipt/invalid")
        .expect(400);
});

test("Customer cannot view another customer's receipt", async () => {
    const otherCustomer = "507f1f77bcf86cd799439099";

    Booking.find.mockReturnValue(query([]));

    await request(createApp({
        role: "Customer",
        id: otherCustomer
    })).get(receiptEndpoint).expect(404);

    expect(Booking.find).toHaveBeenCalledWith({
        status: "Approved",
        customerId: otherCustomer,
        _id: bookingId
    });

    expect(Payment.find).not.toHaveBeenCalled();
});

test("Receipt excludes pending and voided payments from paid total", async () => {
    Payment.find.mockReturnValue(query([
        { bookingId, amount: 200000, status: "Recorded" },
        { bookingId, amount: 100000, status: "Pending" },
        { bookingId, amount: 50000, status: "Voided" }
    ]));

    const res = await request(createApp({ role: "Admin" }))
        .get(receiptEndpoint)
        .expect(200);

    expect(res.body.totals.paid).toBe(200000);
    expect(res.body.totals.outstanding).toBe(850000);
});

test("Reject receipt when recorded payments exceed bill", async () => {
    Payment.find.mockReturnValue(query([
        { bookingId, amount: 2000000, status: "Recorded" }
    ]));

    await request(createApp({ role: "Admin" }))
        .get(receiptEndpoint)
        .expect(409);
});