const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Maintenance = require("../models/Maintenance");
const Rental = require("../models/Rental");

const {
    calculateBookingDuration
} = require("./bookingService");

async function checkVehicleAvailability(
    vehicleId,
    startDate,
    endDate
) {
    if (
        typeof vehicleId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(vehicleId)
    ) {
        throw new Error("Invalid vehicle ID");
    }

    calculateBookingDuration(startDate, endDate);

    // Check whether the vehicle exists.
    const vehicle = await Vehicle.findById(vehicleId);

    if (!vehicle) {
        return {
            available: false,
            reason: "Vehicle not found"
        };
    }

    // Check current vehicle status.
    if (vehicle.status !== "Available") {
        return {
            available: false,
            reason: "Vehicle is not available"
        };
    }

    // Check overlapping bookings.
    const conflictingBooking = await Booking.exists({
        vehicleId,
        status: {
            $in: ["Approved", "Confirmed"]
        },
        startDate: { $lt: endDate },
        endDate: { $gt: startDate }
    });

    if (conflictingBooking) {
        return {
            available: false,
            reason: "Vehicle has a conflicting booking"
        };
    }

    // Check maintenance conflicts.
    const conflictingMaintenance =
        await Maintenance.exists({
            vehicleId,
            $or: [
                {
                    status: "In Progress"
                },
                {
                    status: "Scheduled",
                    startDate: { $lt: endDate },
                    endDate: { $gt: startDate }
                }
            ]
        });

    if (conflictingMaintenance) {
        return {
            available: false,
            reason: "Vehicle has conflicting maintenance"
        };
    }

    // Check rentals associated with the vehicle.
    const bookingIds = await Booking.distinct(
        "_id",
        { vehicleId }
    );

    if (bookingIds.length > 0) {
        const activeRental = await Rental.exists({
            bookingId: { $in: bookingIds },
            status: "Active"
        });

        if (activeRental) {
            return {
                available: false,
                reason: "Vehicle has an active rental"
            };
        }
    }

    return {
        available: true,
        reason: "Vehicle is available"
    };
}

module.exports = {
    checkVehicleAvailability
};
