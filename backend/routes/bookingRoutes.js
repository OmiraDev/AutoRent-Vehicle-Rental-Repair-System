const express = require("express");

const {
    createBooking,
    updateBookingDates,
    getBookingAvailability
} = require("../controllers/bookingController");

const {
    getBookings,
    getBookingById
} = require("../controllers/bookingReadController");

const {
    updateBookingStatus
} = require("../controllers/bookingStatusController");

const {
    deleteBooking
} = require("../controllers/bookingDeleteController");

function createBookingRouter(protect) {
    if (typeof protect !== "function") {
        throw new Error(
            "Booking routes require authentication middleware"
        );
    }

    const router = express.Router();

    // Require authentication for all booking routes
    router.use(protect);

    // Create
    router.post("/", createBooking);

    // Read
    router.get("/", getBookings);
    router.get("/availability", getBookingAvailability);
    router.get("/:id", getBookingById);

    // Update
    router.patch("/:id/status", updateBookingStatus);
    router.patch("/:id", updateBookingDates);

    // Delete
    router.delete("/:id", deleteBooking);

    return router;
}

module.exports = {
    createBookingRouter
};
