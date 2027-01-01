const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const { setTimeout: delay } = require("node:timers/promises");
const { performance } = require("node:perf_hooks");

class BookingLockBusyError extends Error {
    constructor() {
        super("Vehicle booking operation is busy. Please try again.");
        this.name = "BookingLockBusyError";
        this.code = "BOOKING_LOCK_BUSY";
    }
}

async function withDatabaseBookingLock(
    vehicleId,
    operation,
    options = {}
) {
    const key = String(vehicleId).toLowerCase();

    if (!/^[a-f0-9]{24}$/.test(key)) {
        throw new Error("Invalid vehicle lock ID");
    }

    if (typeof operation !== "function") {
        throw new Error("Booking lock operation must be a function");
    }

    const waitMs = options.waitMs ?? 5000;
    const retryMs = options.retryMs ?? 50;

    if (
        !Number.isSafeInteger(waitMs) ||
        waitMs < 0 ||
        !Number.isSafeInteger(retryMs) ||
        retryMs < 1
    ) {
        throw new Error("Invalid database lock timing");
    }

    if (
        mongoose.connection.readyState !== 1 ||
        !mongoose.connection.db
    ) {
        throw new Error("MongoDB connection required for booking lock");
    }

    const locks = mongoose.connection.db.collection(
        "booking_vehicle_locks"
    );

    const owner = randomUUID();
    const deadline = performance.now() + waitMs;

    const writeConcern = {
        w: "majority",
        j: true
    };

    // Acquire a shared MongoDB lock for this vehicle.
    while (true) {
        try {
            await locks.insertOne(
                {
                    _id: key,
                    owner,
                    createdAt: new Date()
                },
                { writeConcern }
            );

            break;

        } catch (error) {
            if (error.code !== 11000) {
                throw error;
            }

            const remaining = deadline - performance.now();

            if (remaining <= 0) {
                throw new BookingLockBusyError();
            }

            await delay(Math.min(retryMs, remaining));
        }
    }

    try {
        return await operation();

    } finally {
        // Release only the lock belonging to this owner.
        const result = await locks.deleteOne(
            {
                _id: key,
                owner
            },
            { writeConcern }
        );

        if (result.deletedCount !== 1) {
            throw new Error("Booking database lock ownership lost");
        }
    }
}

module.exports = {
    withDatabaseBookingLock,
    BookingLockBusyError
};
