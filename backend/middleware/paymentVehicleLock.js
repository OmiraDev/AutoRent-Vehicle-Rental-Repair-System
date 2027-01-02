const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const {
    paymentAmountError,
    paymentUpdateError,
    paymentVoidReasonError
} = require("../validators/paymentInputValidator");
const {
    withVehicleBookingLock
} = require("../services/bookingLockService");

function createBufferedResponse() {
    let statusCode = 200;
    let outcome = null;

    const buffer = {
        status(code) {
            statusCode = code;
            return buffer;
        },

        json(body) {
            outcome = { statusCode, method: "json", body };
            return buffer;
        },

        send(body) {
            outcome = { statusCode, method: "send", body };
            return buffer;
        },

        hasResponse() {
            return outcome !== null;
        },

        flush(res) {
            if (!outcome) {
                throw new Error("Payment response unavailable");
            }

            return res.status(outcome.statusCode)
                [outcome.method](outcome.body);
        }
    };

    return buffer;
}

function withPaymentVehicleLock(handler, options = {}) {
    return async (req, res, next) => {
        let buffered;
        try {
            const allowedRoles = options.adminOnly
                ? ["Admin"] : ["Admin", "Staff"];

            // Preserve existing controller authorization responses.
            if (!req.user || !allowedRoles.includes(req.user.role)) {
                return handler(req, res);
            }

            const id = options.create
                ? req.body?.bookingId : req.params.id;

            if (!mongoose.isObjectIdOrHexString(id)) {
                return handler(req, res);
            }

            let validationError = null;

            if (options.create) {
                validationError = paymentAmountError(req.body?.amount);
            } else if (options.update) {
                validationError = paymentUpdateError(req.body);
            } else if (options.void) {
                validationError = paymentVoidReasonError(req.body?.voidReason);
            }

            if (validationError) {
                return res.status(400).json({ message: validationError });
            }

            const missingPayment = (target = res) => target
                .status(options.missingStatus ?? 404)
                .json({
                    message: options.missingMessage ?? "Payment not found"
                });

            let bookingId = id;

            if (!options.create) {
                const payment = await Payment.findById(id)
                    .select("bookingId");

                if (!payment) return missingPayment();

                bookingId = payment.bookingId;
            }

            const booking = await Booking.findById(bookingId)
                .select("vehicleId");

            if (!booking) {
                return res.status(404).json({
                    message: "Booking not found"
                });
            }

            const vehicleId = String(booking.vehicleId);

            buffered = createBufferedResponse();

            await withVehicleBookingLock(vehicleId, async () => {
                const current = await Booking.findById(bookingId)
                    .select("vehicleId");

                if (!current ||
                    String(current.vehicleId) !== vehicleId) {
                    return buffered.status(409).json({
                        message: "Booking changed. Please retry."
                    });
                }

                if (!options.create) {
                    const payment = await Payment.findById(id)
                        .select("bookingId");

                    if (!payment) return missingPayment(buffered);

                    if (String(payment.bookingId) !== String(bookingId)) {
                        return buffered.status(409).json({
                            message: "Payment relationship changed"
                        });
                    }
                }

                return handler(req, buffered);
            });

            // Send only after the shared lock is released.
            return buffered.flush(res);

        } catch (error) {
            if (res.headersSent) return next(error);

            if (buffered?.hasResponse()) {
                return res.status(500).json({
                    message: "Payment outcome uncertain. Reload records before retrying."
                });
            }

            if (error.code === "BOOKING_LOCK_BUSY") {
                return res.status(503).json({
                    message: "Vehicle operation is busy. Please retry."
                });
            }

            return res.status(500).json({
                message: "Payment concurrency operation failed"
            });
        }
    };
}

module.exports = { withPaymentVehicleLock };
