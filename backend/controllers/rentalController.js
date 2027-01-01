
const Rental = require("../models/Rental");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

// Validate mileage values
const isValidMileage = (value) => {
    if (typeof value !== "number" && typeof value !== "string") {
        return false;
    }

    if (typeof value === "string" && value.trim() === "") {
        return false;
    }

    return Number.isFinite(Number(value)) && Number(value) >= 0;
};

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
        const { bookingId, pickupMileage } = req.body;

        // Find the initial booking
        const initialBooking = await Booking.findById(bookingId);

        if (!initialBooking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        // Only approved bookings can be converted into rentals
        if (initialBooking.status !== "Approved") {
            return res.status(400).json({
                success: false,
                message: "Only approved bookings can be converted into rentals"
            });
        }

        const vehicleId = String(initialBooking.vehicleId);

        // Acquire shared vehicle lock
        const result = await withVehicleBookingLock(
            vehicleId,
            async () => {

                // Reload booking after acquiring lock
                const booking = await Booking.findById(bookingId);

                if (!booking) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Booking not found"
                        }
                    };
                }

                // Check whether booking has changed
                if (String(booking.vehicleId) !== vehicleId) {
                    return {
                        status: 409,
                        body: {
                            success: false,
                            message: "Booking changed. Please try again"
                        }
                    };
                }

                // Recheck booking approval
                if (booking.status !== "Approved") {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "Only approved bookings can be converted into rentals"
                        }
                    };
                }

                // Check whether rental already exists
                const existingRental = await Rental.findOne({
                    bookingId
                });

                if (existingRental) {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "A rental already exists for this booking"
                        }
                    };
                }

                // Find the related vehicle
                const vehicle = await Vehicle.findById(vehicleId);

                if (!vehicle) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Vehicle not found"
                        }
                    };
                }

                // Check vehicle availability
                if (vehicle.status !== "Available") {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "Vehicle is not available"
                        }
                    };
                }

                // Create rental while holding the lock
                const rental = await Rental.create({
                    bookingId,
                    pickupDate: booking.startDate,
                    expectedReturnDate: booking.endDate,
                    pickupMileage
                });

                return {
                    status: 201,
                    body: {
                        success: true,
                        message: "Rental created successfully",
                        data: rental
                    }
                };
            }
        );

        // Send response after releasing the lock
        return res.status(result.status).json(result.body);

       } catch (error) {
        if (error?.code === "BOOKING_LOCK_BUSY") {
            return res.status(503).json({
                success: false,
                message: "Vehicle booking operation is busy. Please try again."
            });
        }

        console.error("Rental creation failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create rental"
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
        const rental = await Rental.findById(req.params.id);

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        // Only Draft rentals can be updated
        if (rental.status !== "Draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft rentals can be updated"
            });
        }

        // Only pickupMileage can be updated
        const allowedFields = ["pickupMileage"];
        const requestedFields = Object.keys(req.body || {});

        const hasInvalidFields = requestedFields.some(
            field => !allowedFields.includes(field)
        );

        if (hasInvalidFields) {
            return res.status(400).json({
                success: false,
                message: "Only pickup mileage can be updated for draft rentals"
            });
        }

        const { pickupMileage } = req.body;

        // Validate pickup mileage
        if (!isValidMileage(pickupMileage)) {
            return res.status(400).json({
                success: false,
                message: "Valid pickup mileage is required"
            });
        }

        rental.pickupMileage = Number(pickupMileage);

        await rental.save();

        res.status(200).json({
            success: true,
            message: "Rental updated successfully",
            data: rental
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update rental"
        });
    }
};
// Delete a rental
const deleteRental = async (req, res) => {
    try {
        const rental = await Rental.findById(req.params.id);

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        // Only draft rentals can be deleted
        if (rental.status !== "Draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft rentals can be deleted"
            });
        }

        await Rental.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Rental deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete rental"
        });
    }
};

// Pickup a vehicle
const pickupRental = async (req, res) => {
    try {
        const { pickupMileage } = req.body;

        const initialRental = await Rental.findById(req.params.id);

        if (!initialRental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        if (initialRental.status !== "Draft") {
            return res.status(400).json({
                success: false,
                message: "Only draft rentals can be picked up"
            });
        }

        if (!isValidMileage(pickupMileage)) {
            return res.status(400).json({
                success: false,
                message: "Valid pickup mileage is required"
            });
        }

        const initialBooking = await Booking.findById(initialRental.bookingId);

        if (!initialBooking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        const vehicleId = String(initialBooking.vehicleId);

        const result = await withVehicleBookingLock(
            vehicleId,
            async () => {
                const rental = await Rental.findById(req.params.id);

                if (!rental) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Rental not found"
                        }
                    };
                }

                if (rental.status !== "Draft") {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "Only draft rentals can be picked up"
                        }
                    };
                }

                const booking = await Booking.findById(rental.bookingId);

                if (!booking) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Booking not found"
                        }
                    };
                }

                if (String(booking.vehicleId) !== vehicleId) {
                    return {
                        status: 409,
                        body: {
                            success: false,
                            message: "Booking vehicle changed during pickup. Please try again."
                        }
                    };
                }

                const vehicle = await Vehicle.findById(vehicleId);

                if (!vehicle) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Vehicle not found"
                        }
                    };
                }

                if (vehicle.status !== "Available") {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "Vehicle is not available"
                        }
                    };
                }

                rental.pickupMileage = Number(pickupMileage);
                rental.status = "Active";

                await rental.save();

                vehicle.status = "Unavailable";
                await vehicle.save();

                return {
                    status: 200,
                    body: {
                        success: true,
                        message: "Vehicle picked up successfully",
                        data: rental
                    }
                };
            }
        );

        return res.status(result.status).json(result.body);

    } catch (error) {
        if (error.code === "BOOKING_LOCK_BUSY") {
            return res.status(503).json({
                success: false,
                message: "Vehicle booking operation is busy. Please try again."
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Return a vehicle
const returnRental = async (req, res) => {
    try {
        const { returnMileage, damageDetails = "" } = req.body;

        // Find initial rental
        const initialRental = await Rental.findById(req.params.id);

        if (!initialRental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        // Only active rentals can be returned
        if (initialRental.status !== "Active") {
            return res.status(400).json({
                success: false,
                message: "Only active rentals can be returned"
            });
        }

        // Validate return mileage
        if (!isValidMileage(returnMileage)) {
            return res.status(400).json({
                success: false,
                message: "Valid return mileage is required"
            });
        }

        // Return mileage cannot be less than pickup mileage
        if (Number(returnMileage) < initialRental.pickupMileage) {
            return res.status(400).json({
                success: false,
                message: "Return mileage cannot be less than pickup mileage"
            });
        }

        // Validate damage details
        if (typeof damageDetails !== "string") {
            return res.status(400).json({
                success: false,
                message: "Damage details must be a string"
            });
        }

        // Find initial booking
        const initialBooking = await Booking.findById(initialRental.bookingId);

        if (!initialBooking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        const vehicleId = String(initialBooking.vehicleId);

        const result = await withVehicleBookingLock(
            vehicleId,
            async () => {
                // Re-fetch rental inside lock
                const rental = await Rental.findById(req.params.id);

                if (!rental) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Rental not found"
                        }
                    };
                }

                if (rental.status !== "Active") {
                    return {
                        status: 400,
                        body: {
                            success: false,
                            message: "Only active rentals can be returned"
                        }
                    };
                }

                // Re-fetch booking inside lock
                const booking = await Booking.findById(rental.bookingId);

                if (!booking) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Booking not found"
                        }
                    };
                }

                if (String(booking.vehicleId) !== vehicleId) {
                    return {
                        status: 409,
                        body: {
                            success: false,
                            message: "Booking vehicle changed during return. Please try again."
                        }
                    };
                }

                // Find vehicle inside lock
                const vehicle = await Vehicle.findById(vehicleId);

                if (!vehicle) {
                    return {
                        status: 404,
                        body: {
                            success: false,
                            message: "Vehicle not found"
                        }
                    };
                }

                // Complete rental
                rental.returnMileage = Number(returnMileage);
                rental.actualReturnDate = new Date();
                rental.damageDetails = damageDetails.trim();
                rental.status = "Completed";

                await rental.save();

                // Update vehicle mileage
                vehicle.mileage = Number(returnMileage);

                // Update vehicle status
                vehicle.status = damageDetails.trim()
                    ? "Maintenance"
                    : "Available";

                await vehicle.save();

                return {
                    status: 200,
                    body: {
                        success: true,
                        message: "Vehicle returned successfully",
                        data: rental
                    }
                };
            }
        );

        return res.status(result.status).json(result.body);

    } catch (error) {
        if (error.code === "BOOKING_LOCK_BUSY") {
            return res.status(503).json({
                success: false,
                message: "Vehicle booking operation is busy. Please try again."
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to return vehicle"
        });
    }
};
// Export controller functions
module.exports = {
    getAllRentals,
    createRental,
    returnRental,
    pickupRental,
    getRentalById,
    updateRental,
    deleteRental
};

  
   
