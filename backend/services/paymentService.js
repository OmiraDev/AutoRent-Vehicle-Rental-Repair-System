const Payment = require("../models/Payment");

function calculateTotalBill(rentalCost, lateFee = 0) {
    if (!Number.isSafeInteger(rentalCost) || rentalCost < 0) {
        throw new Error("Invalid rental cost");
    }

    if (!Number.isSafeInteger(lateFee) || lateFee < 0) {
        throw new Error("Invalid late fee");
    }

    const total = rentalCost + lateFee;

    if (!Number.isSafeInteger(total)) {
        throw new Error("Invalid total amount");
    }

    return total;
}

function calculateBalance(totalBill, totalPaid) {
    if (!Number.isSafeInteger(totalBill) || totalBill < 0) {
        throw new Error("Invalid total bill");
    }

    if (!Number.isSafeInteger(totalPaid) || totalPaid < 0) {
        throw new Error("Invalid paid amount");
    }

    if (totalPaid > totalBill) {
        throw new Error("Overpayment detected");
    }

    return totalBill - totalPaid;
}

async function getTotalPaid(bookingId) {
    const payments = await Payment.find({
        bookingId,
        status: "Recorded"
    });

    return payments.reduce(
        (total, payment) => total + payment.amount,
        0
    );
}

module.exports = {
    calculateTotalBill,
    calculateBalance,
    getTotalPaid
};