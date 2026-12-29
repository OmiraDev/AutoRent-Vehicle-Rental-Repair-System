const vehicleLocks = new Map();

async function withVehicleBookingLock(vehicleId, operation) {
    const key = String(vehicleId);

    const previous =
        vehicleLocks.get(key) ?? Promise.resolve();

    let release;

    const current = new Promise(resolve => {
        release = resolve;
    });

    vehicleLocks.set(key, current);

    await previous;

    try {
        return await operation();
    } finally {
        release();

        if (vehicleLocks.get(key) === current) {
            vehicleLocks.delete(key);
        }
    }
}

module.exports = {
    withVehicleBookingLock
};
