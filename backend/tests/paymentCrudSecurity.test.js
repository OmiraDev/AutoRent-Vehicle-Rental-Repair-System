const express = require("express");
const request = require("supertest");

const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
jest.mock("../services/bookingLockService", () => ({
    withVehicleBookingLock: jest.fn(
        async (_vehicleId, operation) => operation()
    )
}));

const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

const paymentRoutes = require("../routes/paymentRoutes");

const base = "/api/payments";
const id = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";

function api(role) {
    const app = express();

    app.use(express.json());

    app.use((req, res, next) => {
        req.user = { role };
        next();
    });

    app.use(base, paymentRoutes);

    return request(app);
}

const payment = {
    _id: id,
    bookingId,
    amount: 20000,
    paymentType: "Advance",
    method: "Cash",
    reference: "TEST-001",
    status: "Pending",
    updatedAt: new Date("2026-12-28")
};

const vehicleId = "507f1f77bcf86cd799439013";

function mockQuery(value) {
    const query = Promise.resolve(value);
    query.select = jest.fn().mockResolvedValue(value);
    return query;
}

beforeEach(() => {
    withVehicleBookingLock.mockClear();

    jest.spyOn(Payment, "findById")
        .mockReturnValue(mockQuery(payment));

    jest.spyOn(Booking, "findById")
        .mockReturnValue(mockQuery({
            vehicleId,
            status: "Approved",
            totalAmount: 1000
        }));
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("Staff can list payments in newest-first order", async () => {
    const sort = jest.fn().mockResolvedValue([payment]);

    jest.spyOn(Payment, "find")
        .mockReturnValue({ sort });

    const result = await api("Staff")
        .get(base)
        .expect(200);

    expect(sort).toHaveBeenCalledWith({
        createdAt: -1
    });

    expect(result.body[0]._id).toBe(id);
});

test("Staff can retrieve a payment by ID", async () => {
    jest.spyOn(Payment, "findById")
        .mockResolvedValue(payment);

    const result = await api("Staff")
        .get(`${base}/${id}`)
        .expect(200);

    expect(result.body.amount).toBe(20000);
});

test("Reject malformed payment ID", async () => {
    const find = jest.spyOn(Payment, "findById");

    await api("Staff")
        .get(`${base}/invalid-id`)
        .expect(400);

    expect(find).not.toHaveBeenCalled();
});

test("Missing payment returns 404", async () => {
    jest.spyOn(Payment, "findById")
        .mockResolvedValue(null);

    await api("Staff")
        .get(`${base}/${id}`)
        .expect(404);
});

test.each([
    base,
    `${base}/${id}`
])("Customer cannot access staff endpoint %s", async (url) => {
    const find = jest.spyOn(Payment, "find");
    const findById = jest.spyOn(Payment, "findById");

    await api("Customer")
        .get(url)
        .expect(403);

    expect(find).not.toHaveBeenCalled();
    expect(findById).not.toHaveBeenCalled();
});

test("Database retrieval error does not expose internal details", async () => {
    jest.spyOn(Payment, "find").mockReturnValue({
        sort: jest.fn().mockRejectedValue(
            new Error("Private database error")
        )
    });

    const result = await api("Staff")
        .get(base)
        .expect(500);

    expect(result.body.message)
        .toBe("Failed to retrieve payments");

    expect(JSON.stringify(result.body))
        .not.toContain("Private database error");
});

test("Staff cannot delete payments", async () => {
    const remove = jest.spyOn(
        Payment,
        "findOneAndDelete"
    );

    await api("Staff")
        .delete(`${base}/${id}`)
        .expect(403);

    expect(remove).not.toHaveBeenCalled();
});

test("Admin can delete only a pending payment", async () => {
    const remove = jest.spyOn(
        Payment,
        "findOneAndDelete"
    ).mockResolvedValue(payment);

    await api("Admin")
        .delete(`${base}/${id}`)
        .expect(204);

    expect(withVehicleBookingLock).toHaveBeenCalledWith(vehicleId, expect.any(Function));
    expect(remove).toHaveBeenCalledWith({
        _id: id,
        status: "Pending"
    });
});

test("Finalized payments are protected from deletion", async () => {
    const remove = jest.spyOn(
        Payment,
        "findOneAndDelete"
    ).mockResolvedValue(null);

    await api("Admin")
        .delete(`${base}/${id}`)
        .expect(404);

    expect(withVehicleBookingLock).toHaveBeenCalledWith(vehicleId, expect.any(Function));
    expect(remove).toHaveBeenCalledWith({
        _id: id,
        status: "Pending"
    });
});

test.each([
    { status: "Recorded" },
    { paymentDate: "2026-12-28" },
    { bookingId: "507f1f77bcf86cd799439099" },
    {}
])("Reject restricted or empty update %j", async (body) => {
    const find = jest.spyOn(Payment, "findOne");

    await api("Staff")
        .patch(`${base}/${id}`)
        .send(body)
        .expect(400);

    expect(find).not.toHaveBeenCalled();
});

test.each([0, -1, 1.5])(
    "Reject invalid edited amount %s",
    async (amount) => {
        const find = jest.spyOn(Payment, "findOne");

        await api("Staff")
            .patch(`${base}/${id}`)
            .send({ amount })
            .expect(400);

        expect(find).not.toHaveBeenCalled();
    }
);

test("Non-pending payment cannot be edited", async () => {
    jest.spyOn(Payment, "findOne")
        .mockResolvedValue(null);

    const update = jest.spyOn(
        Payment,
        "findOneAndUpdate"
    );

    await api("Staff")
        .patch(`${base}/${id}`)
        .send({ amount: 30000 })
        .expect(404);

    expect(update).not.toHaveBeenCalled();
});

test("Reject duplicate payment reference during editing", async () => {
    jest.spyOn(Payment, "findOne")
        .mockResolvedValue(payment);

    jest.spyOn(Booking, "findById")
        .mockReturnValue(mockQuery({
            vehicleId,
            status: "Approved",
            totalAmount: 1000
        }));

    jest.spyOn(Rental, "findOne")
        .mockResolvedValue(null);

    jest.spyOn(Payment, "find")
        .mockResolvedValue([]);

    const error = new Error("Duplicate reference");
    error.code = 11000;

    jest.spyOn(Payment, "findOneAndUpdate")
        .mockRejectedValue(error);

    await api("Staff")
        .patch(`${base}/${id}`)
        .send({ reference: "EXISTING" })
        .expect(409);
});


test("HTTP response is sent only after shared lock release", async () => {
    const {
        withPaymentVehicleLock
    } = require("../middleware/paymentVehicleLock");

    const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
    };

    let responsesDuringLock;

    withVehicleBookingLock.mockImplementationOnce(
        async (_vehicleId, operation) => {
            await operation();
            responsesDuringLock = response.status.mock.calls.length;
        }
    );

    const handler = async (_req, res) =>
        res.status(201).json({ success: true });

    await withPaymentVehicleLock(handler, { create: true })(
        {
            user: { role: "Staff" },
            body: { bookingId, amount: 20000 }
        },
        response,
        jest.fn()
    );

    expect(responsesDuringLock).toBe(0);
    expect(response.status).toHaveBeenCalledTimes(1);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.json).toHaveBeenCalledWith({ success: true });
});

test("Busy shared lock rejects payment mutation", async () => {
    const error = new Error("Lock busy");
    error.code = "BOOKING_LOCK_BUSY";

    withVehicleBookingLock.mockRejectedValueOnce(error);

    const remove = jest.spyOn(Payment, "findOneAndDelete");

    await api("Admin").delete(`${base}/${id}`).expect(503);

    expect(remove).not.toHaveBeenCalled();
});

test("Unexpected lock acquisition failure prevents mutation", async () => {
    withVehicleBookingLock.mockRejectedValueOnce(
        new Error("Private lock acquisition error")
    );

    const remove = jest.spyOn(Payment, "findOneAndDelete");

    const response = await api("Admin")
        .delete(`${base}/${id}`).expect(500);

    expect(remove).not.toHaveBeenCalled();
    expect(JSON.stringify(response.body))
        .not.toContain("Private lock acquisition error");
});

test("Lock release failure does not return mutation success", async () => {
    const remove = jest.spyOn(Payment, "findOneAndDelete")
        .mockResolvedValue(payment);

    withVehicleBookingLock.mockImplementationOnce(
        async (_vehicleId, operation) => {
            await operation();
            throw new Error("Private lock release error");
        }
    );

    const response = await api("Admin")
        .delete(`${base}/${id}`).expect(500);

    expect(remove).toHaveBeenCalledTimes(1);
    expect(response.body.message).toContain("Reload records");
    expect(JSON.stringify(response.body))
        .not.toContain("Private lock release error");
});

test("Booking relationship is checked again within shared lock", async () => {
    jest.spyOn(Booking, "findById")
        .mockReturnValueOnce(mockQuery({ vehicleId }))
        .mockReturnValueOnce(mockQuery({
            vehicleId: "507f1f77bcf86cd799439099"
        }));

    const remove = jest.spyOn(Payment, "findOneAndDelete");

    await api("Admin").delete(`${base}/${id}`).expect(409);

    expect(remove).not.toHaveBeenCalled();
});
