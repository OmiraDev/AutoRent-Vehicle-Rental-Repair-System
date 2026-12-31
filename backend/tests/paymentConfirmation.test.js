const { confirmPayment } = require("../controllers/paymentController");
const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");

describe("Payment Confirmation API Tests", () => {

    let req;
    let res;

    beforeEach(() => {

        req = {
            user: { role: "Admin" },
            params: {
                id: "507f1f77bcf86cd799439011"
            }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        jest.spyOn(Payment, "findById").mockResolvedValue({
            bookingId: "507f1f77bcf86cd799439012",
            amount: 500000,
            paymentType: "Advance",
            status: "Pending"
        });

        jest.spyOn(Booking, "findById").mockResolvedValue({
            totalAmount: 20000,
            status: "Approved"
        });

        jest.spyOn(Rental, "findOne").mockResolvedValue(null);

        jest.spyOn(Payment, "find").mockResolvedValue([]);

        jest.spyOn(Payment, "findOneAndUpdate")
            .mockResolvedValue({
                status: "Recorded",
                amount: 500000
            });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("Admin can confirm payment", async () => {
        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                totalBillCents: 2000000,
                remainingBalanceCents: 1500000
            })
        );
    });

    test("Staff can confirm payment", async () => {
        req.user.role = "Staff";

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Reject unauthorized user", async () => {
        req.user = null;

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    test("Reject customer access", async () => {
        req.user.role = "Customer";

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
    });

    test("Reject invalid payment ID", async () => {
        req.params.id = "invalid";

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("Reject missing payment", async () => {
        Payment.findById.mockResolvedValue(null);

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });

    test("Reject already recorded payment", async () => {
        Payment.findById.mockResolvedValue({
            status: "Recorded"
        });

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    test("Reject overpayment", async () => {
        Payment.find.mockResolvedValue([
            { amount: 1800000 }
        ]);

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(409);

        expect(Payment.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });
    test("Reject payment changed before confirmation", async () => {
        Payment.findOneAndUpdate.mockResolvedValue(null);

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    test("Handle confirmation database failure", async () => {
        Payment.findOneAndUpdate.mockRejectedValueOnce(
            new Error("Database operation failed")
        );

        await confirmPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
    });
});