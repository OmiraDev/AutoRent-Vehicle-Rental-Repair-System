const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        vehicleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Vehicle",
            required: true
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true,
            validate: {
                validator: function (value) {
                    return value > this.startDate;
                },
                message: "End date must be after start date"
            }
        },

        // Daily rental price captured when the booking is priced.
        // Stored in LKR. Optional for existing legacy bookings.
        dailyRateSnapshot: {
            type: Number,
            min: 0.01,
            validate: {
                validator: function (value) {
                    if (
                        typeof value !== "number" ||
                        !Number.isFinite(value) ||
                        value <= 0 ||
                        !/^\d+(\.\d{1,2})?$/.test(String(value))
                    ) {
                        return false;
                    }

                    const [whole, decimal = ""] = String(value).split(".");

                    const cents =
                        Number(whole) * 100 +
                        Number(decimal.padEnd(2, "0"));

                    return Number.isSafeInteger(cents) && cents > 0;
                },
                message: "Invalid daily rate snapshot"
            }
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0.01
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "Rejected",
                "Cancelled"
            ],
            default: "Pending"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Booking", bookingSchema);