const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");
const Vehicle = require("../models/Vehicle");

const {
    getBillInCents
} = require("../services/paymentService");

const getPaymentDashboard = async (req, res) => {
    try {
        res.set("Cache-Control", "no-store");

        if (!req.user) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        const role = req.user.role;

        if (!["Admin", "Staff", "Customer"].includes(role)) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        const filter = {
            status: "Approved"
        };

        if (role === "Customer") {
            const customerId = req.user._id || req.user.id;

            if (!mongoose.isObjectIdOrHexString(customerId)) {
                return res.status(403).json({
                    message: "Invalid customer identity"
                });
            }

            filter.customerId = customerId;
        }

        const bookings = await Booking.find(filter)
            .select("vehicleId customerId totalAmount status")
            .populate({
                path: "vehicleId",
                model: Vehicle,
                select: "brand model registrationNumber"
            })
            .sort({ createdAt: -1 })
            .lean();

        const bookingIds = bookings.map(
            booking => booking._id
        );

        const [rentals, payments] = await Promise.all([
            Rental.find({
                bookingId: { $in: bookingIds }
            })
                .select("bookingId status lateFee")
                .lean(),

            Payment.find({
                bookingId: { $in: bookingIds }
            })
                .select(
                    "bookingId amount paymentType method " +
                    "reference status paymentDate createdAt" +
                    (role === "Customer" ? "" : " voidReason")
                )
                .sort({ createdAt: -1 })
                .lean()
        ]);

        const rentalMap = new Map(
            rentals.map(rental => [
                String(rental.bookingId),
                rental
            ])
        );

        const bookingData = bookings.map(booking => {
            const rental = rentalMap.get(
                String(booking._id)
            );

            const completedRental =
                rental?.status === "Completed"
                    ? rental
                    : null;

            const {
                rentalCost,
                lateFee
            } = getBillInCents(
                booking,
                completedRental
            );

            const vehicle = booking.vehicleId;

            return {
                id: String(booking._id),

                vehicle: vehicle
                    ? `${vehicle.brand} ${vehicle.model}`
                    : "Vehicle unavailable",

                registrationNumber:
                    vehicle?.registrationNumber || "",

                customer: role === "Customer"
                    ? "My booking"
                    : String(booking.customerId),

                status: booking.status,

                rentalStatus: rental?.status || null,

                rental: rentalCost,

                late: lateFee
            };
        });

        const records = payments.map(payment => ({
            id: String(payment._id),
            bookingId: String(payment.bookingId),
            amount: payment.amount,
            paymentType: payment.paymentType,
            method: payment.method,
            reference: payment.reference,
            status: payment.status,
            date: payment.paymentDate || payment.createdAt,
            ...(role !== "Customer" && {
                voidReason: payment.voidReason || ""
            })
        }));

        return res.status(200).json({
            currency: "LKR",
            unit: "cents",
            bookings: bookingData,
            records
        });

    } catch {
        return res.status(500).json({
            message: "Failed to load payment dashboard"
        });
    }
};

module.exports = {
    getPaymentDashboard
};