const express = require("express");

const router = express.Router();

const {
    createPayment,
    getPayments,
    getPaymentById,
    updatePayment,
    deletePayment,
    voidPayment
} = require("../controllers/paymentController");
// Create payment
router.post("/", createPayment);

// Get all payments
router.get("/", getPayments);

// Get payment by ID
router.get("/:id", getPaymentById);

// Update payment
router.patch("/:id", updatePayment);

// Delete payment
router.delete("/:id", deletePayment);

module.exports = router;
// Void recorded payment
router.patch("/:id/void", voidPayment);