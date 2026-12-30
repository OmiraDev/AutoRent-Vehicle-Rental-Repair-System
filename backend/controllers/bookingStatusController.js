const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const {
    validateBookingInput
} = require("../validators/bookingValidator");

const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

// PATCH /api/bookings/:id/status
async function updateBookingStatus(req, res) {
    const userId = String(
        req.user?._id ?? req.user?.id ?? ""
    );

    if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const role = req.user.role;

    if (!["Admin", "Staff", "Customer"].includes(role)) {
        return res.status(403).json({
            success: false,
            message: "Access denied"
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

    const body = req.body;

    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body) ||
        Object.keys(body).length !== 1 ||
        !["Approved", "Rejected", "Cancelled"].includes(body.status)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking status"
        });
    }

    const nextStatus = body.status;

    if (
        role === "Customer" &&
        nextStatus !== "Cancelled"
    ) {
        return res.status(403).json({
            success: false,
            message: "Customers can only cancel bookings"
        });
    }

    try {
        const filter = {
            _id: bookingId
        };

        if (role === "Customer") {
            filter.customerId = userId;
        }

        const initialBooking = await Booking.findOne(filter);

        if (!initialBooking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        const result = await withVehicleBookingLock(
            initialBooking.vehicleId,
            async () => {
                const reply = (status, body) => ({ status, body });
                // Reload after obtaining the lock
                const booking = await Booking.findOne(filter);

                if (!booking) {
                    return reply(404, {
                        success: false,
                        message: "Booking not found"
                    });
                }

                if (
                    String(booking.vehicleId) !==
                    String(initialBooking.vehicleId)
                ) {
                    return reply(409, {
                        success: false,
                        message: "Booking changed. Please try again"
                    });
                }

                const validTransition =
                    booking.status === "Pending" ||
                    (
                        booking.status === "Approved" &&
                        nextStatus === "Cancelled"
                    );

                if (!validTransition) {
                    return reply(409, {
                        success: false,
                        message: "Invalid booking status transition"
                    });
                }

                const [linkedRental, linkedPayment] =
                    await Promise.all([
                        Rental.exists({ bookingId }),
                        Payment.exists({ bookingId })
                    ]);

                if (linkedRental || linkedPayment) {
                    return reply(409, {
                        success: false,
                        message: "Booking has linked rental or payment records"
                    });
                }

                // Verify availability again before approval
                if (nextStatus === "Approved") {
                    let dates;

                    try {
                        dates = validateBookingInput({
                            vehicleId: String(booking.vehicleId),
                            startDate: booking.startDate
                                .toISOString().slice(0, 10),
                            endDate: booking.endDate
                                .toISOString().slice(0, 10)
                        });

                        if (
                            dates.startDate.getTime() !==
                                booking.startDate.getTime() ||
                            dates.endDate.getTime() !==
                                booking.endDate.getTime()
                        ) {
                            throw new Error("Invalid booking dates");
                        }
                    } catch (error) {
                        return reply(409, {
                            success: false,
                            message: "Booking dates are no longer valid"
                        });
                    }

                    const availability =
                        await checkVehicleAvailability(
                            dates.vehicleId,
                            dates.startDate,
                            dates.endDate
                        );

                    if (!availability.available) {
                        return reply(409, {
                            success: false,
                            message: availability.reason
                        });
                    }
                }

                // Conditional update against concurrent modifications
                const updatedBooking =
                    await Booking.findOneAndUpdate(
                        {
                            ...filter,
                            vehicleId: booking.vehicleId,
                            status: booking.status,
                            startDate: booking.startDate,
                            endDate: booking.endDate,
                            totalAmount: booking.totalAmount,
                            updatedAt: booking.updatedAt
                        },
                        {
                            $set: {
                                status: nextStatus
                            }
                        },
                        {
                            returnDocument: "after",
                            runValidators: true
                        }
                    );

                if (!updatedBooking) {
                    return reply(409, {
                        success: false,
                        message: "Booking changed. Please refresh and try again"
                    });
                }

                return reply(200, {
                    success: true,
                    message: "Booking status updated successfully",
                    data: updatedBooking
                });
            }
        );
        return res.status(result.status).json(result.body);

    } catch (error) {
        if (error?.code === "BOOKING_LOCK_BUSY") {
            return res.status(503).json({
                success: false,
                message: "Vehicle booking operation is busy. Please try again."
            });
        }

        console.error("Booking status update failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to update booking status"
        });
    }
}

module.exports = {
    updateBookingStatus
};
