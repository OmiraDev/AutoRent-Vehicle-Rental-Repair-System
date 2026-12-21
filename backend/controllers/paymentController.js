const Payment = require("../models/Payment");
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const createPayment = async (req, res) => {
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

       const booking = await Booking.findById(bookingId);

if (!booking) {
    return res.status(404).json({
        message: "Booking not found"
    });
}

if (!["Confirmed", "Completed"].includes(booking.status)) {
    return res.status(400).json({
        message: "Booking is not eligible for payment"
    });
}

if (paymentType === "Advance" &&
    booking.status !== "Confirmed") {
    return res.status(400).json({
        message: "Advance payment requires a confirmed booking"
    });
}

if (paymentType === "Final") {
    const rental = await Rental.findOne({
        bookingId,
        status: "Completed"
    });

    if (!rental) {
        return res.status(400).json({
            message: "Rental must be completed before final payment"
        });
    }
} 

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

        const payment = await Payment.findOneAndUpdate(
            { _id: id, status: "Pending" },
            { $set: changes },
            { new: true, runValidators: true }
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
                new: true,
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

module.exports = {
    createPayment,
    getPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
    voidPayment
};