const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"]
        },

        passwordHash: {
            type: String,
            required: [true, "Password hash is required"],
            select: false
        },

        phone: {
            type: String,
            trim: true,
            default: ""
        },

        role: {
            type: String,
            enum: ["Admin", "Staff", "Customer"],
            default: "Customer",
            required: true
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
            required: true
        }
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false
        }
    }
);

module.exports = mongoose.model("User", userSchema);