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
            dailyRateSnapshot: vehicle.dailyRate,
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

const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

// PATCH /api/bookings/:id
async function updateBookingDates(req, res) {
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
            message: "Only customers can update booking dates"
        });
    }

    const bookingId = req.params.id;

    if (
        typeof bookingId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(bookingId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking ID"
        });
    }

    // Allow date changes only
    const body = req.body;

    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        Object.keys(body).length !== 2 ||
        !Object.keys(body).every(
            field => ["startDate", "endDate"].includes(field)
        )
    ) {
        return res.status(400).json({
            success: false,
            message: "Only startDate and endDate are allowed"
        });
    }

    try {
        // Check booking ownership
        const booking = await Booking.findOne({
            _id: bookingId,
            customerId
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (booking.status !== "Pending") {
            return res.status(409).json({
                success: false,
                message: "Only pending bookings can be updated"
            });
        }

        // Validate new dates
        let input;

        try {
            input = validateBookingInput({
                vehicleId: String(booking.vehicleId),
                startDate: body.startDate,
                endDate: body.endDate
            });
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // Protect linked rental and payment records
        const [linkedRental, linkedPayment] = await Promise.all([
            Rental.exists({ bookingId }),
            Payment.exists({ bookingId })
        ]);

        if (linkedRental || linkedPayment) {
            return res.status(409).json({
                success: false,
                message: "Booking has linked rental or payment records"
            });
        }

        const {
            vehicleId,
            startDate,
            endDate
        } = input;

        // Recheck availability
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

        // Recalculate booking cost
        const durationDays = calculateBookingDuration(
            startDate,
            endDate
        );

        const totalCents = calculateBookingCost(
            durationDays,
            toCents(vehicle.dailyRate)
        );

        const totalAmount = totalCents / 100;

        if (toCents(totalAmount) !== totalCents) {
            throw new Error("Booking price exceeds safe precision");
        }

        // Prevent overwriting concurrent changes
        const updateFilter = {
            _id: bookingId,
            customerId,
            vehicleId: booking.vehicleId,
            status: "Pending",
            startDate: booking.startDate,
            endDate: booking.endDate,
            dailyRateSnapshot: booking.dailyRateSnapshot === undefined
                ? { $exists: false }
                : booking.dailyRateSnapshot,
            totalAmount: booking.totalAmount,
            updatedAt: booking.updatedAt
        };

        // Validate the updated Mongoose document
        booking.startDate = startDate;
        booking.endDate = endDate;
        booking.dailyRateSnapshot = vehicle.dailyRate;
        booking.totalAmount = totalAmount;

        await booking.validate();

        const updatedBooking = await Booking.findOneAndUpdate(
            updateFilter,
            {
                $set: {
                    startDate,
                    endDate,
                    dailyRateSnapshot: vehicle.dailyRate,
                    totalAmount
                }
            },
            {
                returnDocument: "after"
            }
        );

        if (!updatedBooking) {
            return res.status(409).json({
                success: false,
                message: "Booking changed. Please refresh and try again"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking updated successfully",
            data: updatedBooking
        });

    } catch (error) {
        console.error("Booking update failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to update booking"
        });
    }
}

module.exports.updateBookingDates = updateBookingDates;

// GET /api/bookings/availability
async function getBookingAvailability(req, res) {
    const userId = String(
        req.user?._id ?? req.user?.id ?? ""
    );

    if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    if (!["Customer", "Staff", "Admin"].includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "Access denied"
        });
    }

    let input;

    try {
        input = validateBookingInput(req.query);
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

        // Check actual database availability
        const availability = await checkVehicleAvailability(
            vehicleId,
            startDate,
            endDate
        );

        if (!availability.available) {
            if (availability.reason === "Vehicle not found") {
                return res.status(404).json({
                    success: false,
                    message: "Vehicle not found"
                });
            }

            return res.status(200).json({
                success: true,
                data: {
                    available: false,
                    reason: availability.reason
                }
            });
        }

        const vehicle = await Vehicle.findById(vehicleId);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                message: "Vehicle not found"
            });
        }

        if (vehicle.status !== "Available") {
            return res.status(200).json({
                success: true,
                data: {
                    available: false,
                    reason: "Vehicle is not available"
                }
            });
        }

        const durationDays = calculateBookingDuration(
            startDate,
            endDate
        );

        const dailyRateCents = toCents(vehicle.dailyRate);

        const totalCents = calculateBookingCost(
            durationDays,
            dailyRateCents
        );

        const estimatedCost = totalCents / 100;

        if (toCents(estimatedCost) !== totalCents) {
            throw new Error("Booking price exceeds safe precision");
        }

        return res.status(200).json({
            success: true,
            data: {
                available: true,
                reason: "Vehicle is available",
                vehicleId,
                startDate: startDate.toISOString().slice(0, 10),
                endDate: endDate.toISOString().slice(0, 10),
                durationDays,
                dailyRate: vehicle.dailyRate,
                estimatedCost,
                currency: "LKR"
            }
        });

    } catch (error) {
        console.error(
            "Booking availability check failed:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to check booking availability"
        });
    }
}

module.exports.getBookingAvailability = getBookingAvailability;
