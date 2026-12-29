const { voidPayment } = require("../controllers/paymentController");
const Payment = require("../models/Payment");

describe("Payment Void Tests", () => {

    let req;
    let res;

    beforeEach(() => {
        req = {
            user: { role: "Admin" },
            params: {
                id: "507f1f77bcf86cd799439011"
            },
            body: {
                voidReason: "Incorrect payment amount"
            }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        jest.spyOn(Payment, "findOneAndUpdate")
            .mockResolvedValue(null);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("Admin can void recorded payment", async () => {
        Payment.findOneAndUpdate.mockResolvedValue({
            status: "Voided"
        });

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(200);

        expect(Payment.findOneAndUpdate).toHaveBeenCalledWith(
            { _id: req.params.id, status: "Recorded" },
            {
                $set: {
                    status: "Voided",
                    voidReason: req.body.voidReason
                }
            },
            { returnDocument: "after", runValidators: true }
        );
    });

    test("Staff can void payment", async () => {
        req.user.role = "Staff";

        Payment.findOneAndUpdate.mockResolvedValue({
            status: "Voided"
        });

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
    });

    test("Reject unauthorized user", async () => {
        req.user = null;

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(401);
    });

    test("Reject customer access", async () => {
        req.user.role = "Customer";

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(403);
    });

    test("Reject invalid payment ID", async () => {
        req.params.id = "invalid";

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("Reject empty void reason", async () => {
        req.body.voidReason = "";

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test("Reject unavailable recorded payment", async () => {
        Payment.findOneAndUpdate.mockResolvedValue(null);

        await voidPayment(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

});