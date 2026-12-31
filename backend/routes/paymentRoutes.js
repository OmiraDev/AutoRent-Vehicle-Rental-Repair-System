const {
    getPaymentDashboard,
    getPaymentReceipt
} = require("../controllers/paymentDashboardController");

const express = require("express");
const { withPaymentVehicleLock } = require("../middleware/paymentVehicleLock");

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
router.post("/", withPaymentVehicleLock(createPayment, { create: true }));

// Get all payments
router.get("/", getPayments);

// Get payment by ID
router.get("/dashboard", getPaymentDashboard);
router.get("/receipt/:bookingId", getPaymentReceipt);

router.get("/:id", getPaymentById);

// Update payment
router.patch("/:id", withPaymentVehicleLock(updatePayment, { update: true, missingMessage: "Pending payment not found" }));

// Delete payment
router.delete("/:id", withPaymentVehicleLock(deletePayment, { adminOnly: true, missingMessage: "Pending payment not found" }));

// Void payment
router.patch("/:id/void", withPaymentVehicleLock(voidPayment, { void: true, missingStatus: 409, missingMessage: "Recorded payment not found or already voided" }));

// Confirm payment
router.patch("/:id/confirm", withPaymentVehicleLock(confirmPayment));
// Get booking payment balance
router.get("/balance/:bookingId", getPaymentBalance);
module.exports = router;
