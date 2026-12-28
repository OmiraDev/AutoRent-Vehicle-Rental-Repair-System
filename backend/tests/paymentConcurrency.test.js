const {
    createPayment,
    updatePayment
} = require("../controllers/paymentController");

const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const bookingId = "507f1f77bcf86cd799439012";
const firstId = "507f1f77bcf86cd799439013";
const secondId = "507f1f77bcf86cd799439014";

let rows;
let sequence;

function response() {
    return {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };
}

function draft(id, amount) {
    return {
        _id: id,
        bookingId,
        amount,
        paymentType: "Advance",
        status: "Pending",
        updatedAt: new Date("2026-12-28")
    };
}

function create(amount, reference, res) {
    return createPayment({
        user: { role: "Staff" },
        body: {
            bookingId,
            amount,
            paymentType: "Advance",
            method: "Cash",
            reference
        }
    }, res);
}

function edit(id, amount, res) {
    return updatePayment({
        user: { role: "Staff" },
        params: { id },
        body: { amount }
    }, res);
}

function reservedAmount() {
    return rows.reduce((sum, row) => sum + row.amount, 0);
}

function status(res) {
    return res.status.mock.calls[0]?.[0];
}

beforeEach(() => {
    rows = [];
    sequence = 0;

    jest.spyOn(Booking, "findById")
        .mockResolvedValue({
            status: "Approved",
            totalAmount: 1000
        });

    jest.spyOn(Rental, "findOne")
        .mockResolvedValue(null);

    jest.spyOn(Payment, "find")
        .mockImplementation(async (query) =>
            rows
                .filter(row =>
                    row.bookingId === query.bookingId &&
                    query.status.$in.includes(row.status) &&
                    row._id !== query._id?.$ne
                )
                .map(row => ({ ...row }))
        );

    jest.spyOn(Payment, "create")
        .mockImplementation(async (data) => {
            const row = {
                ...data,
                _id: `new-${++sequence}`
            };

            rows.push(row);

            return row;
        });

    jest.spyOn(Payment, "findOne")
        .mockImplementation(async (query) => {
            const row = rows.find(item =>
                item._id === query._id &&
                item.status === query.status
            );

            return row ? { ...row } : null;
        });

    jest.spyOn(Payment, "findOneAndUpdate")
        .mockImplementation(async (query, update) => {
            const row = rows.find(item =>
                item._id === query._id &&
                item.status === query.status
            );

            if (!row) return null;

            Object.assign(row, update.$set);

            return { ...row };
        });
});

afterEach(() => {
    jest.restoreAllMocks();
});

test("Concurrent payment drafts must not exceed booking balance", async () => {
    const a = response();
    const b = response();

    await Promise.all([
        create(60000, "CONCURRENT-A", a),
        create(60000, "CONCURRENT-B", b)
    ]);

    expect(reservedAmount()).toBeLessThanOrEqual(100000);

    expect([status(a), status(b)].sort())
        .toEqual([201, 409]);
});

test("Concurrent draft edits must not exceed booking balance", async () => {
    rows = [
        draft(firstId, 20000),
        draft(secondId, 20000)
    ];

    const a = response();
    const b = response();

    await Promise.all([
        edit(firstId, 60000, a),
        edit(secondId, 60000, b)
    ]);

    expect(reservedAmount()).toBeLessThanOrEqual(100000);

    expect([status(a), status(b)].sort())
        .toEqual([200, 409]);
});

test("Concurrent creation and editing must not exceed booking balance", async () => {
    rows = [draft(firstId, 20000)];

    const a = response();
    const b = response();

    await Promise.all([
        create(60000, "CONCURRENT-C", a),
        edit(firstId, 60000, b)
    ]);

    expect(reservedAmount()).toBeLessThanOrEqual(100000);

    expect([status(a), status(b)])
        .toContain(409);
});

test("Booking lock is released after balance rejection", async () => {
    const a = response();
    const b = response();

    await create(100001, "REJECT-A", a);
    await create(60000, "ACCEPT-B", b);

    expect(status(a)).toBe(409);
    expect(status(b)).toBe(201);
    expect(reservedAmount()).toBe(60000);
});

test("Booking lock is released after a database error", async () => {
    const a = response();
    const b = response();

    Payment.create.mockRejectedValueOnce(
        new Error("Database operation failed")
    );

    await create(60000, "ERROR-A", a);
    await create(60000, "RETRY-B", b);

    expect(status(a)).toBe(500);
    expect(status(b)).toBe(201);
    expect(reservedAmount()).toBe(60000);
});
