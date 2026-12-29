const Payment = require("../models/Payment");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const {
    getBillInCents,
    calculateBalance,
    getTotalPaid,
    preparePaymentConfirmation,
    centsToRupees
} = require("../services/paymentService");
const processingBookings = new Set();

function acquireBookingLock(bookingId, res) {
    const key = String(bookingId).toLowerCase();

    if (processingBookings.has(key)) {
        res.status(409).json({
            message: "Another payment is being processed"
        });

        return null;
    }

    processingBookings.add(key);

    return key;
}

function releaseBookingLock(key) {
    if (key) {
        processingBookings.delete(key);
    }
}

async function checkEligibility(bookingId, paymentType, res) {
    const booking = await Booking.findById(bookingId);
    if (!booking) {
        res.status(404).json({ message: "Booking not found" });
        return null;
    }
    if (booking.status !== "Approved") {
        res.status(400).json({ message: "Payment requires an approved booking" });
        return null;
    }

    const rental = await Rental.findOne({ bookingId, status: "Completed" });
    if (paymentType === "Final" && rental?.status !== "Completed") {
        res.status(400).json({ message: "Rental must be completed before final payment" });
        return null;
    }
    return { booking, rental };
}

async function checkDraftBalance(bookingId, amount, context, res, excludeId) {
    const { totalBill } = getBillInCents(
        context.booking,
        context.rental
    );

    const query = {
        bookingId,
        status: { $in: ["Pending", "Recorded"] }
    };

    if (excludeId) {
        query._id = { $ne: excludeId };
    }

    const payments = await Payment.find(query);

    const reserved = payments.reduce(
        (total, payment) => total + payment.amount,
        0
    );

    if (
        !Number.isSafeInteger(reserved) ||
        reserved < 0 ||
        amount > totalBill - reserved
    ) {
        res.status(409).json({
            message: "Payment exceeds available balance"
        });
        return false;
    }

    return true;
}

const createPayment = async (req, res) => {
    let lockKey;

    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        if (!["Admin", "Staff"].includes(req.user.role)) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const {
            bookingId,
            amount,
            paymentType,
            method,
            reference
        } = req.body || {};

        if (!mongoose.isObjectIdOrHexString(bookingId)) {
            return res.status(400).json({
                message: "Invalid booking ID"
            });
        }

        if (!Number.isSafeInteger(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Invalid payment amount"
            });
        }

        lockKey = acquireBookingLock(bookingId, res);

        if (!lockKey) return;

        const context = await checkEligibility(bookingId, paymentType, res);
        if (!context) return;

        if (!(await checkDraftBalance(
            bookingId, amount, context, res
        ))) return;

        const payment = await Payment.create({
            bookingId,
            amount,
            paymentType,
            method,
            reference,
            status: "Pending"
        });

        return res.status(201).json({
            message: "Payment draft created successfully",
            payment
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Duplicate payment reference"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid payment details"
            });
        }

        return res.status(500).json({
            message: "Internal server error"
        });
    } finally {
        releaseBookingLock(lockKey);
    }
};

// Check staff permissions
const checkStaff = (req, res) => {
    if (!req.user) {
        res.status(401).json({
            message: "Authentication required"
        });
        return false;
    }

    if (!["Admin", "Staff"].includes(req.user.role)) {
        res.status(403).json({
            message: "Access denied"
        });
        return false;
    }

    return true;
};

// Get all payments
const getPayments = async (req, res) => {
    try {
        if (!checkStaff(req, res)) return;

        const payments = await Payment.find()
            .sort({ createdAt: -1 });

        return res.status(200).json(payments);

    } catch (error) {
        return res.status(500).json({
            message: "Failed to retrieve payments"
        });
    }
};

// Get payment by ID
const getPaymentById = async (req, res) => {
    try {
        if (!checkStaff(req, res)) return;

        const { id } = req.params;

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "Invalid payment ID"
            });
        }

        const payment = await Payment.findById(id);

        if (!payment) {
            return res.status(404).json({
                message: "Payment not found"
            });
        }

        return res.status(200).json(payment);

    } catch (error) {
        return res.status(500).json({
            message: "Failed to retrieve payment"
        });
    }
};

// Update pending payment
const updatePayment = async (req, res) => {
    let lockKey;

    try {
        if (!checkStaff(req, res)) return;

        const { id } = req.params;

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "Invalid payment ID"
            });
        }

        const allowedFields = [
            "amount",
            "method",
            "paymentType",
            "reference"
        ];

        const changes = req.body || {};
        const fields = Object.keys(changes);

        if (
            fields.length === 0 ||
            fields.some(field => !allowedFields.includes(field))
        ) {
            return res.status(400).json({
                message: "Invalid update fields"
            });
        }

        if (
            fields.includes("amount") &&
            (!Number.isSafeInteger(changes.amount) ||
                changes.amount <= 0)
        ) {
            return res.status(400).json({
                message: "Invalid payment amount"
            });
        }

        const draft = await Payment.findOne({ _id: id, status: "Pending" });
        if (!draft) {
            return res.status(404).json({ message: "Pending payment not found" });
        }
        lockKey = acquireBookingLock(draft.bookingId, res);

        if (!lockKey) return;

        const context = await checkEligibility(
            draft.bookingId, changes.paymentType ?? draft.paymentType, res
        );
        if (!context) return;

        if (!(await checkDraftBalance(
            draft.bookingId,
            changes.amount ?? draft.amount,
            context,
            res,
            id
        ))) return;

        const payment = await Payment.findOneAndUpdate(
            { _id: id, status: "Pending", updatedAt: draft.updatedAt },
            { $set: changes },
            { returnDocument: "after", runValidators: true }
        );

        if (!payment) {
            return res.status(404).json({
                message: "Pending payment not found"
            });
        }

        return res.status(200).json({
            message: "Payment updated successfully",
            payment
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Duplicate payment reference"
            });
        }

        if (error.name === "ValidationError" ||
            error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid payment details"
            });
        }

        return res.status(500).json({
            message: "Failed to update payment"
        });
    } finally {
        releaseBookingLock(lockKey);
    }
};

// Delete pending payment - Admin only
const deletePayment = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        if (req.user.role !== "Admin") {
            return res.status(403).json({
                message: "Admin access required"
            });
        }

        const { id } = req.params;

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "Invalid payment ID"
            });
        }

        const payment = await Payment.findOneAndDelete({
            _id: id,
            status: "Pending"
        });

        if (!payment) {
            return res.status(404).json({
                message: "Pending payment not found"
            });
        }

        return res.status(204).send();

    } catch (error) {
        return res.status(500).json({
            message: "Failed to delete payment"
        });
    }
};

// Void a recorded payment
const voidPayment = async (req, res) => {
    try {
        if (!checkStaff(req, res)) return;

        const { id } = req.params;
        const { voidReason } = req.body || {};

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "Invalid payment ID"
            });
        }

        if (
            typeof voidReason !== "string" ||
            voidReason.trim().length < 5 ||
            voidReason.trim().length > 500
        ) {
            return res.status(400).json({
                message: "Provide a valid void reason"
            });
        }

        const payment = await Payment.findOneAndUpdate(
            {
                _id: id,
                status: "Recorded"
            },
            {
                $set: {
                    status: "Voided",
                    voidReason: voidReason.trim()
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!payment) {
            return res.status(409).json({
                message: "Recorded payment not found or already voided"
            });
        }

        return res.status(200).json({
            message: "Payment voided successfully",
            payment
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to void payment"
        });
    }
};

// Confirm payment
const confirmPayment = async (req, res) => {
    let lockKey;

    try {
        if (!checkStaff(req, res)) return;

        const { id } = req.params;

        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "Invalid payment ID"
            });
        }

        const payment = await Payment.findById(id);

        if (!payment) {
            return res.status(404).json({
                message: "Payment not found"
            });
        }

        if (payment.status !== "Pending") {
            return res.status(409).json({
                message: "Payment is not pending"
            });
        }

        const bookingId = payment.bookingId.toString();

        lockKey = acquireBookingLock(bookingId, res);

        if (!lockKey) return;

        const context = await checkEligibility(bookingId, payment.paymentType, res);
        if (!context) return;
        const { booking, rental } = context;

        const { totalBill } = getBillInCents(booking, rental);
        const totalPaid = await getTotalPaid(bookingId);

        const confirmation = preparePaymentConfirmation(
            payment,
            totalBill,
            totalPaid
        );

        const updatedPayment = await Payment.findOneAndUpdate(
            {
                _id: id,
                status: "Pending",
                amount: payment.amount,
                paymentType: payment.paymentType,
                updatedAt: payment.updatedAt
            },
            {
                $set: {
                    status: confirmation.status,
                    paymentDate: confirmation.paymentDate
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedPayment) {
            return res.status(409).json({
                message: "Payment changed or already processed"
            });
        }

        return res.status(200).json({
            message: "Payment confirmed successfully",
            payment: updatedPayment,
            totalBillCents: totalBill,
            remainingBalanceCents:
                confirmation.remainingBalance
        });

    } catch (error) {
        if ([
            "Payment exceeds remaining balance",
            "Bill already fully paid",
            "Overpayment detected",
            "Invalid payment amount"
        ].includes(error.message)) {
            return res.status(409).json({
                message: error.message
            });
        }

        return res.status(500).json({
            message: "Payment confirmation failed"
        });

    } finally {
        releaseBookingLock(lockKey);
    }
};

// Get payment balance
const getPaymentBalance = async (req, res) => {
    try {
        if (!checkStaff(req, res)) return;

        const { bookingId } = req.params;

        if (!mongoose.isObjectIdOrHexString(bookingId)) {
            return res.status(400).json({
                message: "Invalid booking ID"
            });
        }

        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        const rental = await Rental.findOne({
            bookingId,
            status: "Completed"
        });

        const { rentalCost, lateFee, totalBill } = getBillInCents(booking, rental);
        const totalPaid = await getTotalPaid(bookingId);

        const remainingBalance = calculateBalance(
            totalBill,
            totalPaid
        );

        return res.status(200).json({
            bookingId,
            currency: "LKR",
            rentalCost: centsToRupees(rentalCost),
            lateFee: centsToRupees(lateFee),
            totalBill: centsToRupees(totalBill),
            totalPaid: centsToRupees(totalPaid),
            remainingBalance: centsToRupees(
                remainingBalance
            ),
            paymentStatus:
                remainingBalance === 0
                    ? "Fully Paid"
                    : totalPaid > 0
                    ? "Partially Paid"
                    : "Unpaid"
        });

    } catch (error) {
        if (error.message === "Overpayment detected") {
            return res.status(409).json({
                message: "Recorded payments exceed the bill"
            });
        }

        return res.status(500).json({
            message: "Failed to calculate balance"
        });
    }
};

module.exports = {
    createPayment,
    getPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
    voidPayment,
    confirmPayment,
    getPaymentBalance
};
