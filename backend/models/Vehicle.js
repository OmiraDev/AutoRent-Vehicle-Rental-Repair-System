const mongoose = require("mongoose");

const vehicleSchema = new mongoose.Schema(
    {
        registrationNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },
        brand: {
            type: String,
            required: true,
            trim: true
        },
        model: {
            type: String,
            required: true,
            trim: true
        },
        year: {
            type: Number,
            required: true,
            min: 1900
        },
        type: {
            type: String,
            required: true,
            trim: true
        },
        transmission: {
            type: String,
            required: true,
            enum: ["Manual", "Automatic"]
        },
        dailyRate: {
            type: Number,
            required: true,
            min: 0.01
        },
        mileage: {
            type: Number,
            required: true,
            min: 0
        },
        imageUrl: {
            type: String,
            trim: true,
            default: ""
        },
        status: {
            type: String,
            enum: ["Available", "Unavailable", "Maintenance"],
            default: "Available"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);