
const express = require("express");

const router = express.Router();

const {
    getAllRentals,
    createRental,
    getRentalById,
    updateRental,
    deleteRental
} = require("../controllers/rentalController");

// Get all rentals
router.get("/", getAllRentals);

// Create a new rental
router.post("/", createRental);

// Get a rental by ID
router.get("/:id", getRentalById);

// Update a rental
router.put("/:id", updateRental);

// Delete a rental
router.delete("/:id", deleteRental);

module.exports = router;
