const mongoose = require("mongoose");

const rentalSchema = new mongoose.Schema(
    {
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Booking",
            required: true,
            unique: true
        },

        pickupDate: {
            type: Date,
            required: true
        },

        expectedReturnDate: {
            type: Date,
            required: true
        },

        actualReturnDate: {
            type: Date,
            default: null
        },

        pickupMileage: {
            type: Number,
            required: true,
            min: 0
        },

        returnMileage: {
            type: Number,
            default: null,
            min: 0
        },

        lateFee: {
            type: Number,
            default: 0,
            min: 0
        },

        damageDetails: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["Draft", "Active", "Completed"],
            default: "Draft"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Rental", rentalSchema);