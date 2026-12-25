const { createPayment, updatePayment, confirmPayment } = require("../controllers/paymentController");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const Rental = require("../models/Rental");

const bookingId = "507f1f77bcf86cd799439012";
const id = "507f1f77bcf86cd799439011";
const draft = { bookingId, status: "Pending", paymentType: "Final", amount: 10505 };
let res;

beforeEach(() => {
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    jest.spyOn(Booking, "findById").mockResolvedValue({ status: "Approved", totalAmount: 100.05 });
    jest.spyOn(Rental, "findOne").mockResolvedValue({ status: "Completed", lateFee: 5 });
    jest.spyOn(Payment, "findById").mockResolvedValue(draft);
    jest.spyOn(Payment, "findOne").mockResolvedValue({ ...draft, paymentType: "Advance" });
    jest.spyOn(Payment, "find").mockResolvedValue([]);
    jest.spyOn(Payment, "create").mockResolvedValue(draft);
    jest.spyOn(Payment, "findOneAndUpdate").mockResolvedValue({ ...draft, status: "Recorded" });
});

afterEach(() => jest.restoreAllMocks());

test("Booking schema agrees with the booking team", () => {
    expect(Booking.schema.path("status").enumValues).toEqual([
        "Pending", "Approved", "Rejected", "Cancelled"
    ]);
});

describe.each([
    ["create", createPayment, { bookingId, amount: draft.amount, paymentType: "Final", method: "Cash", reference: "P1" }],
    ["edit", updatePayment, { paymentType: "Final" }],
    ["confirm", confirmPayment, {}]
])("%s final payment", (action, handler, body) => {
    const run = () => handler({ user: { role: "Staff" }, params: { id }, body }, res);

    test.each(["Pending", "Rejected", "Cancelled", "Confirmed", "Completed"])(
        "blocks %s bookings", async status => {
            Booking.findById.mockResolvedValue({ status });
            await run();
            expect(res.status).toHaveBeenCalledWith(400);
            expect(Payment.create).not.toHaveBeenCalled();
            expect(Payment.findOneAndUpdate).not.toHaveBeenCalled();
        }
    );

    test.each([null, "Draft", "Active"])("blocks missing or unfinished rental (%s)", async status => {
        Rental.findOne.mockResolvedValue(status && { status });
        await run();
        expect(Rental.findOne).toHaveBeenCalledWith({ bookingId, status: "Completed" });
        expect(res.status).toHaveBeenCalledWith(400);
        expect(Payment.create).not.toHaveBeenCalled();
        expect(Payment.findOneAndUpdate).not.toHaveBeenCalled();
    });

    test("allows approved booking with completed rental", async () => {
        await run();
        expect(res.status).toHaveBeenCalledWith(action === "create" ? 201 : 200);
        if (action === "confirm") {
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                totalBillCents: 10505, remainingBalanceCents: 0
            }));
        }
    });
});
