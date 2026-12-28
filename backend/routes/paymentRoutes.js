const {
    getPaymentDashboard,
    getPaymentReceipt
} = require("../controllers/paymentDashboardController");

const express = require("express");

const router = express.Router();

const {
    createPayment,
    getPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
    voidPayment,
    confirmPayment,
    getPaymentBalance
} = require("../controllers/paymentController");
// Create payment
router.post("/", createPayment);

// Get all payments
router.get("/", getPayments);

// Get payment by ID
router.get("/dashboard", getPaymentDashboard);
router.get("/receipt/:bookingId", getPaymentReceipt);

router.get("/:id", getPaymentById);

// Update payment
router.patch("/:id", updatePayment);

// Delete payment
router.delete("/:id", deletePayment);

// Void payment
router.patch("/:id/void", voidPayment);

// Confirm payment
router.patch("/:id/confirm", confirmPayment);
// Get booking payment balance
router.get("/balance/:bookingId", getPaymentBalance);
module.exports = router;