const {
    calculateTotalBill,
    calculateBalance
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