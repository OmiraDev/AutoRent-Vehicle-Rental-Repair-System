const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true
        },

        amount: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isSafeInteger,
                message: "Amount must be an integer"
            }
        },

        paymentType: {
            type: String,
            enum: ["Advance", "Final"],
            required: true
        },

        method: {
            type: String,
            enum: ["Cash", "Card", "Bank Transfer"],
            required: true
        },

        reference: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },

        status: {
            type: String,
            enum: ["Pending", "Recorded", "Voided"],
            default: "Pending"
        },

        paymentDate: {
            type: Date,
            default: null
        },

        voidReason: {
            type: String,
            trim: true,
            required: function () {
                return this.status === "Voided";
            }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Payment", paymentSchema);