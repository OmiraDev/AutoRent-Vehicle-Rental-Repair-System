const express = require("express");
const router = express.Router();

const {
    create: addVehicle,
    list: getAllVehicles,
    getById: getVehicleById,
    update: updateVehicle,
    remove: deleteVehicle
} = require("../controllers/VehicleController");

const { validateVehicle } = require("../validators/vehicleValidator");

// Add Vehicle
router.post("/", validateVehicle, addVehicle);

// Get All Vehicles
router.get("/", getAllVehicles);

// Get Vehicle By ID
router.get("/:id", getVehicleById);

// Update Vehicle
router.put("/:id", validateVehicle, updateVehicle);
router.patch("/:id", validateVehicle, updateVehicle);

// Delete Vehicle
router.delete("/:id", deleteVehicle);

module.exports = router;
