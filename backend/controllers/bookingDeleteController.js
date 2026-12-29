const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

// DELETE /api/bookings/:id
async function deleteBooking(req, res) {
    const userId = String(
        req.user?._id ?? req.user?.id ?? ""
    );

    // Authentication
    if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const role = req.user.role;

    // Authorization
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

    try {
        const filter = {
            _id: bookingId
        };

        // Customer ownership restriction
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

        return await withVehicleBookingLock(
            initialBooking.vehicleId,
            async () => {
                // Reload booking after obtaining the lock
                const booking = await Booking.findOne(filter);

                if (!booking) {
                    return res.status(404).json({
                        success: false,
                        message: "Booking not found"
                    });
                }

                if (
                    String(booking.vehicleId) !==
                    String(initialBooking.vehicleId)
                ) {
                    return res.status(409).json({
                        success: false,
                        message: "Booking changed. Please try again"
                    });
                }

                // Validate deletion eligibility
                if (
                    !["Pending", "Cancelled"].includes(
                        booking.status
                    )
                ) {
                    return res.status(409).json({
                        success: false,
                        message:
                            "Only pending or cancelled bookings can be deleted"
                    });
                }

                // Protect related records
                const [linkedRental, linkedPayment] =
                    await Promise.all([
                        Rental.exists({ bookingId }),
                        Payment.exists({ bookingId })
                    ]);

                if (linkedRental || linkedPayment) {
                    return res.status(409).json({
                        success: false,
                        message:
                            "Booking has linked rental or payment records"
                    });
                }

                // Prevent deletion after concurrent changes
                const deletedBooking =
                    await Booking.findOneAndDelete({
                        ...filter,
                        vehicleId: booking.vehicleId,
                        status: booking.status,
                        startDate: booking.startDate,
                        endDate: booking.endDate,
                        totalAmount: booking.totalAmount,
                        updatedAt: booking.updatedAt
                    });

                if (!deletedBooking) {
                    return res.status(409).json({
                        success: false,
                        message:
                            "Booking changed. Please refresh and try again"
                    });
                }

                return res.status(204).end();
            }
        );

    } catch (error) {
        console.error("Booking deletion failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to delete booking"
        });
    }
}

module.exports = {
    deleteBooking
};
