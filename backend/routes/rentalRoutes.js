
const express = require("express");

const router = express.Router();

const {
    getAllRentals,
    createRental,
    getRentalById,
    updateRental,
    deleteRental,
    pickupRental,
    returnRental
} = require("../controllers/rentalController");

// Get all rentals
router.get("/", getAllRentals);

// Create a new rental
router.post("/", createRental);

// Get a rental by ID
router.get("/:id", getRentalById);

// Pickup a vehicle
router.patch("/:id/pickup", pickupRental);

// Return a vehicle
router.patch("/:id/return", returnRental);

// Update a rental
router.put("/:id", updateRental);
router.patch("/:id", updateRental);

// Delete a rental
router.delete("/:id", deleteRental);

module.exports = router;
