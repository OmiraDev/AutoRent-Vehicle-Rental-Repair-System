const mongoose = require("mongoose");
const Maintenance = require("../models/Maintenance");

const Vehicle = require("../models/Vehicle");

const isValidDate = (dateString) => {
    if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};

const isValidCost = (cost) => {
    return (
        cost !== null &&
        typeof cost !== "boolean" &&
        cost !== "" &&
        !(typeof cost === "string" && cost.trim() === "") &&
        Number.isFinite(Number(cost)) &&
        /^\d+(\.\d{1,2})?$/.test(String(cost)) &&
        Number(cost) >= 0
    );
};

// Create Maintenance
const createMaintenance = async (req, res) => {
    try {
        const {
            vehicleId,
            type,
            description,
            startDate,
            endDate,
            cost
        } = req.body;

        if (!vehicleId || !type || !description || !startDate || !endDate || cost === undefined) {
            return res.status(400).json({
                message: "All required fields must be provided"
            });

        }

        if (typeof type !== "string" || type.trim() === "") {
            return res.status(400).json({
                message: "Maintenance type must be a non-empty string"
            });
        }

        if (typeof description !== "string" || description.trim() === "") {
            return res.status(400).json({
                message: "Maintenance description must be a non-empty string"
            });
        }


        if (!mongoose.Types.ObjectId.isValid(vehicleId)) {
            return res.status(400).json({
                message: "Invalid vehicle ID"
            });
        }

        const vehicle = await Vehicle.findById(vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                message: "Vehicle not found"
            });
        }

        if (!isValidDate(startDate) || !isValidDate(endDate)) {
            return res.status(400).json({
                message: "Invalid maintenance dates"
            });
        }



        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({
                message: "Invalid maintenance dates"
            });
        }

        if (end <= start) {
            return res.status(400).json({
                message: "End date must be after start date"
            });
        }

        if (!isValidCost(cost)) {
            return res.status(400).json({
                message: "Cost must be a valid non-negative number"
            });
        }

        // Check overlapping maintenance
        const overlapping = await Maintenance.findOne({
            vehicleId,
            status: { $in: ["Scheduled", "In Progress"] },
            startDate: { $lt: end },
            endDate: { $gt: start }
        });

        if (overlapping) {
            return res.status(409).json({
                message: "Vehicle already has maintenance during this period"
            });
        }

        const maintenance = await Maintenance.create({
            vehicleId,
            type,
            description,
            startDate: start,
            endDate: end,
            cost: Number(cost)
        });

        return res.status(201).json({
            message: "Maintenance created successfully",
            maintenance
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to create maintenance"
        });
    }
};

// Get All Maintenance
const getAllMaintenance = async (req, res) => {
    try {
        const maintenance = await Maintenance.find()
            .sort({ startDate: 1 });

        return res.status(200).json(maintenance);

    } catch (error) {
        return res.status(500).json({
            message: "Failed to retrieve maintenance records"
        });
    }
};

// Get Maintenance By ID
const getMaintenanceById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findById(id);

        if (!maintenance) {
            return res.status(404).json({
                message: "Maintenance record not found"
            });
        }

        return res.status(200).json(maintenance);

    } catch (error) {
        return res.status(500).json({
            message: "Failed to retrieve maintenance record"
        });
    }
};

// Update Maintenance
const updateMaintenance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findById(id);

        if (!maintenance) {
            return res.status(404).json({
                message: "Maintenance record not found"
            });
        }

        if (["Completed", "Cancelled"].includes(maintenance.status)) {
            return res.status(400).json({
                message: "Completed or cancelled maintenance cannot be updated"
            });
        }

        const allowedFields = [
            "type",
            "description",
            "startDate",
            "endDate",
            "cost"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }


        const unsupportedFields = Object.keys(req.body || {}).filter(
            field => !allowedFields.includes(field)
        );

        if (unsupportedFields.length > 0) {
            return res.status(400).json({
                message: `Unsupported update field(s): ${unsupportedFields.join(", ")}`
            });
        }


        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "At least one editable field is required"
            });
        }

        if (
            (updates.startDate !== undefined && !isValidDate(updates.startDate)) ||
            (updates.endDate !== undefined && !isValidDate(updates.endDate))
        ) {
            return res.status(400).json({
                message: "Invalid maintenance date range"
            });
        }

        const start = new Date(updates.startDate ?? maintenance.startDate);
        const end = new Date(updates.endDate ?? maintenance.endDate);

        if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
            return res.status(400).json({
                message: "Invalid maintenance date range"
            });
        }

        if (updates.cost !== undefined) {
            if (!isValidCost(updates.cost)) {
                return res.status(400).json({
                    message: "Cost must be a valid non-negative number"
                });
            }

            updates.cost = Number(updates.cost);
        }


        if (
            updates.type !== undefined &&
            (typeof updates.type !== "string" || updates.type.trim() === "")
        ) {
            return res.status(400).json({
                message: "Maintenance type must be a non-empty string"
            });
        }

        if (
            updates.description !== undefined &&
            (typeof updates.description !== "string" || updates.description.trim() === "")
        ) {
            return res.status(400).json({
                message: "Description must be a non-empty string"
            });
        }


        const overlapping = await Maintenance.findOne({
            _id: { $ne: id },
            vehicleId: maintenance.vehicleId,
            status: { $in: ["Scheduled", "In Progress"] },
            startDate: { $lt: end },
            endDate: { $gt: start }
        });

        if (overlapping) {
            return res.status(409).json({
                message: "Vehicle already has maintenance during this period"
            });
        }

        updates.startDate = start;
        updates.endDate = end;

        Object.assign(maintenance, updates);

        await maintenance.save();

        return res.status(200).json({
            message: "Maintenance updated successfully",
            maintenance
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to update maintenance"
        });
    }
};

// Delete Maintenance
const deleteMaintenance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findById(id);

        if (!maintenance) {
            return res.status(404).json({
                message: "Maintenance record not found"
            });
        }

        if (maintenance.status !== "Scheduled") {
            return res.status(400).json({
                message: "Only scheduled maintenance can be deleted"
            });
        }

        await Maintenance.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Maintenance deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to delete maintenance"
        });
    }
};



// Start Maintenance
const startMaintenance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findOneAndUpdate(
            {
                _id: id,
                status: "Scheduled",
                startDate: { $lte: new Date() }
            },
            {
                $set: {
                    status: "In Progress",
                    startedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!maintenance) {
            const existing = await Maintenance.findById(id);

            if (!existing) {
                return res.status(404).json({
                    message: "Maintenance record not found"
                });
            }

            return res.status(409).json({
                message: "Maintenance is no longer scheduled"
            });
        }

        return res.status(200).json({
            message: "Maintenance started successfully",
            maintenance
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to start maintenance"
        });
    }
};


// Complete Maintenance
const completeMaintenance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findOneAndUpdate(
            {
                _id: id,
                status: "In Progress",
                startDate: { $lte: new Date() },
                startedAt: {
                    $ne: null,
                    $lte: new Date()
                }
            },
            {
                $set: {
                    status: "Completed",
                    completedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );



        if (!maintenance) {
            const existing = await Maintenance.findById(id);

            if (!existing) {
                return res.status(404).json({
                    message: "Maintenance record not found"
                });
            }

            return res.status(409).json({
                message: "Maintenance is no longer in progress"
            });
        }

        return res.status(200).json({
            message: "Maintenance completed successfully",
            maintenance
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to complete maintenance"
        });
    }
};

// Cancel Maintenance
const cancelMaintenance = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findOneAndUpdate(
            {
                _id: id,
                status: { $in: ["Scheduled", "In Progress"] }
            },
            {
                $set: {
                    status: "Cancelled"
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!maintenance) {
            const existing = await Maintenance.findById(id);

            if (!existing) {
                return res.status(404).json({
                    message: "Maintenance record not found"
                });
            }

            return res.status(409).json({
                message: "This maintenance can no longer be cancelled"
            });
        }

        return res.status(200).json({
            message: "Maintenance cancelled successfully",
            maintenance
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to cancel maintenance"
        });
    }
};


module.exports = {
    createMaintenance,
    getAllMaintenance,
    getMaintenanceById,
    updateMaintenance,
    deleteMaintenance,
    startMaintenance,
    completeMaintenance,
    cancelMaintenance
};
