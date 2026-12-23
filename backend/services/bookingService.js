const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;


function calculateBookingDuration(startDate, endDate) {
    if (
        !(startDate instanceof Date) ||
        !(endDate instanceof Date) ||
        !Number.isFinite(startDate.getTime()) ||
        !Number.isFinite(endDate.getTime())
    ) {
        throw new Error("Invalid booking dates");
    }

    const durationDays =
        (endDate.getTime() - startDate.getTime()) /
        MILLISECONDS_PER_DAY;

    if (!Number.isSafeInteger(durationDays) || durationDays <= 0) {
        throw new Error("Invalid booking duration");
    }

    return durationDays;
}

// Calculate booking cost in cents
function calculateBookingCost(durationDays, dailyRateCents) {
    if (!Number.isSafeInteger(durationDays) || durationDays <= 0) {
        throw new Error("Invalid booking duration");
    }

    if (!Number.isSafeInteger(dailyRateCents) || dailyRateCents <= 0) {
        throw new Error("Invalid daily rate");
    }

    const total = durationDays * dailyRateCents;

    if (!Number.isSafeInteger(total)) {
        throw new Error("Invalid booking cost");
    }

    return total;
}

module.exports = {
    calculateBookingDuration,
    calculateBookingCost
};