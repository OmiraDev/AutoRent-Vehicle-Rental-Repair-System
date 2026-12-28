const { createPayment, updatePayment } =
    require("../controllers/paymentController");

const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const Rental = require("../models/Rental");

const bookingId = "507f1f77bcf86cd799439012";
const id = "507f1f77bcf86cd799439011";

let res;

beforeEach(() => {
    res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };

    jest.spyOn(Booking, "findById").mockResolvedValue({
        status: "Approved",
        totalAmount: 1000
    });

    jest.spyOn(Rental, "findOne").mockResolvedValue(null);
    jest.spyOn(Payment, "find").mockResolvedValue([]);
    jest.spyOn(Payment, "create").mockResolvedValue({});

    jest.spyOn(Payment, "findOne").mockResolvedValue({
        bookingId,
        amount: 20000,
        paymentType: "Advance",
        status: "Pending"
    });

    jest.spyOn(Payment, "findOneAndUpdate")
        .mockResolvedValue({});
});

afterEach(() => jest.restoreAllMocks());

function create(amount) {
    return createPayment({
        user: { role: "Staff" },
        body: {
            bookingId,
            amount,
            paymentType: "Advance",
            method: "Cash",
            reference: "TEST001"
        }
    }, res);
}

function edit(amount) {
    return updatePayment({
        user: { role: "Staff" },
        params: { id },
        body: { amount }
    }, res);
}

test("Reject draft above total bill", async () => {
    await create(100001);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(Payment.create).not.toHaveBeenCalled();
});

test("Accept draft equal to total bill", async () => {
    await create(100000);
    expect(res.status).toHaveBeenCalledWith(201);
});

test("Reject draft above available balance", async () => {
    Payment.find.mockResolvedValue([{ amount: 80000 }]);
    await create(20001);
    expect(res.status).toHaveBeenCalledWith(409);
});

test("Accept draft within available balance", async () => {
    Payment.find.mockResolvedValue([{ amount: 80000 }]);
    await create(20000);
    expect(res.status).toHaveBeenCalledWith(201);
});

test("Reject edited draft above available balance", async () => {
    Payment.find.mockResolvedValue([{ amount: 90000 }]);
    await edit(10001);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(Payment.findOneAndUpdate).not.toHaveBeenCalled();
});

test("Exclude current draft when checking edit balance", async () => {
    await edit(100000);

    expect(Payment.find).toHaveBeenCalledWith({
        bookingId,
        status: { $in: ["Pending", "Recorded"] },
        _id: { $ne: id }
    });

    expect(res.status).toHaveBeenCalledWith(200);
});