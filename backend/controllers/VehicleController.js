
const Vehicle = require("../models/Vehicle");
const mongoose = require("mongoose");

// Handle database and validation errors
const handleError = (error, res) => {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Registration number already exists"
        });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};

// Add Vehicle
const addVehicle = async (req, res) => {
    try {
        const vehicle = new Vehicle(req.body);
        await vehicle.save();

        res.status(201).json({
            success: true,
            message: "Vehicle added successfully",
            data: vehicle
        });
    } catch (error) {
        handleError(error, res);
    }
};

// Get All Vehicles with Search and Filters
const getAllVehicles = async (req, res) => {
    try {
        const {
            search,
            type,
            transmission,
            status,
            minRate,
            maxRate,
            year
        } = req.query;

        const filter = {};

        if (search) {
            const searchRegex = new RegExp(
                search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                "i"
            );

            filter.$or = [
                { brand: searchRegex },
                { model: searchRegex },
                { registrationNumber: searchRegex }
            ];
        }

        if (type) filter.type = type;
        if (transmission) filter.transmission = transmission;
        if (status) filter.status = status;
        if (year) filter.year = Number(year);

        if (minRate !== undefined || maxRate !== undefined) {
            filter.dailyRate = {};

            if (minRate !== undefined) {
                filter.dailyRate.$gte = Number(minRate);
            }

            if (maxRate !== undefined) {
                filter.dailyRate.$lte = Number(maxRate);
            }

            if (
                (minRate !== undefined && (!Number.isFinite(Number(minRate)) || Number(minRate) < 0)) ||
                (maxRate !== undefined && (!Number.isFinite(Number(maxRate)) || Number(maxRate) < 0)) ||
                (minRate !== undefined && maxRate !== undefined && Number(minRate) > Number(maxRate))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid rate range"
                });
            }
        }

        const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: vehicles.length,
            data: vehicles
        });
    } catch (error) {
        handleError(error, res);
    }
};

// Get Vehicle By ID
const getVehicleById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid vehicle ID"
            });
        }

        const vehicle = await Vehicle.findById(req.params.id);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        res.status(200).json({
            success: true,
            data: vehicle
        });
    } catch (error) {
        handleError(error, res);
    }
};

// Update Vehicle
const updateVehicle = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid vehicle ID"
            });
        }

        const vehicle = await Vehicle.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Vehicle updated successfully",
            data: vehicle
        });
    } catch (error) {
        handleError(error, res);
    }
};

// Delete Vehicle
const deleteVehicle = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid vehicle ID"
            });
        }

        const vehicle = await Vehicle.findByIdAndDelete(req.params.id);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Vehicle deleted successfully"
        });
    } catch (error) {
        handleError(error, res);
    }
};

module.exports = {
    addVehicle,
    getAllVehicles,
    getVehicleById,
    updateVehicle,
    deleteVehicle
};
