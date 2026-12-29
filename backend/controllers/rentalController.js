
const Rental = require("../models/Rental");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");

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

        // Check whether booking exists
        const booking = await Booking.findById(bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

       // Check whether booking is approved
       if (booking.status !== "Approved") {
          return res.status(400).json({
             success: false,
             message: "Only approved bookings can be converted into rentals"
    });
}

        // Check whether rental already exists
        const existingRental = await Rental.findOne({ bookingId });

        if (existingRental) {
            return res.status(400).json({
                success: false,
                message: "A rental already exists for this booking"
            });
        }

        // Find the vehicle related to the booking
        const vehicle = await Vehicle.findById(booking.vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        // Check vehicle availability
        if (vehicle.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "Vehicle is not available"
            });
        }

        // Create rental
        const rental = await Rental.create({
            bookingId,
            pickupDate: booking.startDate,
            expectedReturnDate: booking.endDate,
            pickupMileage
        });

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

        const rental = await Rental.findById(req.params.id);

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        if (rental.status !== "Draft") {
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
        const booking = await Booking.findById(rental.bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        const vehicle = await Vehicle.findById(booking.vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        if (vehicle.status !== "Available") {
            return res.status(400).json({
                success: false,
                message: "Vehicle is not available"
            });
        }

        rental.pickupMileage = Number(pickupMileage);
        rental.status = "Active";

        await rental.save();

        vehicle.status = "Unavailable";
        await vehicle.save();

        res.status(200).json({
            success: true,
            message: "Vehicle picked up successfully",
            data: rental
        });

    } catch (error) {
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

        // Find rental
        const rental = await Rental.findById(req.params.id);

        if (!rental) {
            return res.status(404).json({
                success: false,
                message: "Rental not found"
            });
        }

        // Only active rentals can be returned
        if (rental.status !== "Active") {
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
        if (Number(returnMileage) < rental.pickupMileage) {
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

        // Find related booking
        const booking = await Booking.findById(rental.bookingId);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        // Find related vehicle
        const vehicle = await Vehicle.findById(booking.vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        // Complete the rental
        rental.returnMileage = Number(returnMileage);
        rental.actualReturnDate = new Date();
        rental.damageDetails = damageDetails.trim();
        rental.status = "Completed";

        await rental.save();

        // Update vehicle mileage
        vehicle.mileage = Number(returnMileage);

        // Update vehicle status based on damage details
        vehicle.status = damageDetails.trim()
            ? "Maintenance"
            : "Available";

        await vehicle.save();
            res.status(200).json({
            success: true,
            message: "Vehicle returned successfully",
            data: rental
        });

       } catch (error) {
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

  
   
