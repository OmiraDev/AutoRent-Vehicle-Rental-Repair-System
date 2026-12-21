const express = require("express");
const router = express.Router();

const {
    createMaintenance,
    getAllMaintenance,
    getMaintenanceById,
    updateMaintenance,
    deleteMaintenance,
    startMaintenance,
    completeMaintenance,
    cancelMaintenance
} = require("../controllers/maintenanceController");

// Create maintenance
router.post("/", createMaintenance);

// Get all maintenance records
router.get("/", getAllMaintenance);

// Get maintenance by ID
router.get("/:id", getMaintenanceById);

// Update maintenance
router.put("/:id", updateMaintenance);

// Delete maintenance
router.delete("/:id", deleteMaintenance);

// Start maintenance
router.patch("/:id/start", startMaintenance);

// Complete maintenance
router.patch("/:id/complete", completeMaintenance);

// Cancel maintenance
router.patch("/:id/cancel", cancelMaintenance);

module.exports = router;