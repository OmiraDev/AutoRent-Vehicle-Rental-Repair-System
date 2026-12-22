
const Rental = require("../models/Rental");

// Get all rentals
const getAllRentals = async (req, res) => {
    try {
        const rentals = await Rental.find().populate("bookingId");

        res.status(200).json({
            success: true,
            count: rentals.length,
            data: rentals
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Create a new rental
const createRental = async (req, res) => {
    try {
        const rental = await Rental.create(req.body);

        res.status(201).json({
            success: true,
            message: "Rental created successfully",
            data: rental
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
// Get a rental by ID
const getRentalById = async (req, res) => {
    try {
        const rental = await Rental.findById(req.params.id)
            .populate("bookingId");

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        res.status(200).json({
            success: true,
            data: rental
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Update a rental
const updateRental = async (req, res) => {
    try {
        const rental = await Rental.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Rental updated successfully",
            data: rental
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
// Delete a rental
const deleteRental = async (req, res) => {
    try {
        const rental = await Rental.findByIdAndDelete(req.params.id);

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Rental deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Export controller functions
module.exports = {
    getAllRentals,
    createRental,
    getRentalById,
    updateRental,
    deleteRental
};

  
   
