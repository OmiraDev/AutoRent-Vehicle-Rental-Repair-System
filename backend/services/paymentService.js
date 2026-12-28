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

function validatePaymentAmount(totalBill, totalPaid, amount) {

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid payment amount");
    }

    const remainingBalance = calculateBalance(
        totalBill,
        totalPaid
    );

    if (remainingBalance === 0) {
        throw new Error("Bill already fully paid");
    }

    if (amount > remainingBalance) {
        throw new Error("Payment exceeds remaining balance");
    }

    return {
        totalBill,
        totalPaid,
        paymentAmount: amount,
        remainingBalance: remainingBalance - amount
    };
}

function preparePaymentConfirmation(
    payment,
    totalBill,
    totalPaid
) {
    if (!payment) {
        throw new Error("Payment not found");
    }

    if (payment.status !== "Pending") {
        throw new Error("Only pending payments can be recorded");
    }

    const result = validatePaymentAmount(
        totalBill,
        totalPaid,
        payment.amount
    );

    return {
        status: "Recorded",
        paymentDate: new Date(),
        remainingBalance: result.remainingBalance
    };
}

function rupeesToCents(rupees) {
    if (
        !Number.isFinite(rupees) ||
        rupees < 0 ||
        !/^\d+(\.\d{1,2})?$/.test(String(rupees))
    ) {
        throw new Error("Invalid rupee amount");
    }

    const [whole, decimal = ""] = String(rupees).split(".");

    const cents = Number(whole) * 100 +
        Number(decimal.padEnd(2, "0"));

    if (!Number.isSafeInteger(cents)) {
        throw new Error("Amount exceeds safe limit");
    }

    return cents;
}

function centsToRupees(cents) {
    if (!Number.isSafeInteger(cents) || cents < 0) {
        throw new Error("Invalid cents amount");
    }

    return cents / 100;
}

// Existing API contract: Booking and Rental charges in LKR, Payment.amount in cents.
// Both balance and confirmation must convert charges exactly once.
function getBillInCents(booking, rental) {
    const rentalCost = rupeesToCents(booking.totalAmount);
    const lateFee = rupeesToCents(rental?.lateFee ?? 0);
    return { rentalCost, lateFee, totalBill: calculateTotalBill(rentalCost, lateFee) };
}

module.exports = {
    getBillInCents,
    calculateTotalBill,
    calculateBalance,
    getTotalPaid,
    validatePaymentAmount,
    preparePaymentConfirmation,
    rupeesToCents,
    centsToRupees
};