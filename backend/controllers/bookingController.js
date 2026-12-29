const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");

const {
    validateBookingInput
} = require("../validators/bookingValidator");

const {
    calculateBookingDuration,
    calculateBookingCost
} = require("../services/bookingService");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

// Convert LKR to integer cents
function toCents(amount) {
    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d+(\.\d{1,2})?$/.test(String(amount))
    ) {
        throw new Error("Invalid booking price");
    }

    const [whole, decimal = ""] = String(amount).split(".");

    const cents =
        Number(whole) * 100 +
        Number(decimal.padEnd(2, "0"));

    if (!Number.isSafeInteger(cents) || cents <= 0) {
        throw new Error("Invalid booking price");
    }

    return cents;
}

async function createBooking(req, res) {
    // Authentication and authorization
    const customerId = String(
        req.user?._id ?? req.user?.id ?? ""
    );

    if (!/^[a-fA-F0-9]{24}$/.test(customerId)) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    if (req.user.role !== "Customer") {
        return res.status(403).json({
            success: false,
            message: "Only customers can create bookings"
        });
    }

    // Validate booking input
    let input;

    try {
        input = validateBookingInput(req.body);
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    try {
        const {
            vehicleId,
            startDate,
            endDate
        } = input;

        // Check vehicle availability
        const availability = await checkVehicleAvailability(
            vehicleId,
            startDate,
            endDate
        );

        if (!availability.available) {
            return res.status(
                availability.reason === "Vehicle not found"
                    ? 404
                    : 409
            ).json({
                success: false,
                message: availability.reason
            });
        }

        // Retrieve current vehicle price
        const vehicle = await Vehicle.findById(vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        if (vehicle.status !== "Available") {
            return res.status(409).json({
                success: false,
                message: "Vehicle is not available"
            });
        }

        // Calculate booking duration
        const durationDays = calculateBookingDuration(
            startDate,
            endDate
        );

        // Calculate cost using integer cents
        const dailyRateCents = toCents(vehicle.dailyRate);

        const totalCents = calculateBookingCost(
            durationDays,
            dailyRateCents
        );

        // Store booking total in LKR
        const totalAmount = totalCents / 100;

        if (toCents(totalAmount) !== totalCents) {
            throw new Error("Booking price exceeds safe precision");
        }

        // Save booking
        const booking = await Booking.create({
            customerId,
            vehicleId,
            startDate,
            endDate,
            totalAmount,
            status: "Pending"
        });

        return res.status(201).json({
            success: true,
            message: "Booking created successfully",
            data: booking
        });

    } catch (error) {
        console.error("Booking creation failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create booking"
        });
    }
}

module.exports = {
    createBooking
};
