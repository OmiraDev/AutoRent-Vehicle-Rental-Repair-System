const {
    calculateTotalBill,
    calculateBalance,
    validatePaymentAmount,
    preparePaymentConfirmation
} = require("../services/paymentService");

describe("Payment Service Tests", () => {

    test("Calculate total bill with late fee", () => {
        expect(calculateTotalBill(1500000, 200000))
            .toBe(1700000);
    });

    test("Calculate total bill without late fee", () => {
        expect(calculateTotalBill(1500000))
            .toBe(1500000);
    });

    test("Calculate remaining balance", () => {
        expect(calculateBalance(1700000, 500000))
            .toBe(1200000);
    });

    test("Full payment should return zero balance", () => {
        expect(calculateBalance(1700000, 1700000))
            .toBe(0);
    });

    test("Reject negative rental cost", () => {
        expect(() => calculateTotalBill(-1000, 0))
            .toThrow("Invalid rental cost");
    });

    test("Reject negative late fee", () => {
        expect(() => calculateTotalBill(1500000, -100))
            .toThrow("Invalid late fee");
    });

    test("Reject overpayment", () => {
        expect(() => calculateBalance(100000, 150000))
            .toThrow("Overpayment detected");
    });

    test("Reject negative payment", () => {
        expect(() => calculateBalance(100000, -500))
            .toThrow("Invalid paid amount");
    });

}); 
describe("Overpayment Validation Tests", () => {

    test("Allow valid partial payment", () => {
        const result = validatePaymentAmount(
            2000000, 500000, 1000000
        );

        expect(result.remainingBalance).toBe(500000);
    });

    test("Allow exact remaining payment", () => {
        const result = validatePaymentAmount(
            2000000, 500000, 1500000
        );

        expect(result.remainingBalance).toBe(0);
    });

    test("Reject excessive payment", () => {
        expect(() =>
            validatePaymentAmount(2000000, 500000, 1600000)
        ).toThrow("Payment exceeds remaining balance");
    });

    test("Reject payment for fully paid bill", () => {
        expect(() =>
            validatePaymentAmount(2000000, 2000000, 10000)
        ).toThrow("Bill already fully paid");
    });

    test("Reject zero payment", () => {
        expect(() =>
            validatePaymentAmount(2000000, 500000, 0)
        ).toThrow("Invalid payment amount");
    });

    test("Reject negative payment", () => {
        expect(() =>
            validatePaymentAmount(2000000, 500000, -100)
        ).toThrow("Invalid payment amount");
    });

});
describe("Payment Confirmation Tests", () => {

    test("Confirm a valid pending payment", () => {
        const payment = {
            status: "Pending",
            amount: 500000
        };

        const result = preparePaymentConfirmation(
            payment, 2000000, 0
        );

        expect(result.status).toBe("Recorded");
        expect(result.paymentDate).toBeInstanceOf(Date);
        expect(result.remainingBalance).toBe(1500000);
    });

    test("Reject already recorded payment", () => {
        const payment = {
            status: "Recorded",
            amount: 500000
        };

        expect(() =>
            preparePaymentConfirmation(payment, 2000000, 0)
        ).toThrow("Only pending payments can be recorded");
    });

    test("Reject voided payment", () => {
        const payment = {
            status: "Voided",
            amount: 500000
        };

        expect(() =>
            preparePaymentConfirmation(payment, 2000000, 0)
        ).toThrow("Only pending payments can be recorded");
    });

    test("Reject missing payment", () => {
        expect(() =>
            preparePaymentConfirmation(null, 2000000, 0)
        ).toThrow("Payment not found");
    });

    test("Reject overpayment during confirmation", () => {
        const payment = {
            status: "Pending",
            amount: 1600000
        };

        expect(() =>
            preparePaymentConfirmation(
                payment, 2000000, 500000
            )
        ).toThrow("Payment exceeds remaining balance");
    });

});