const validateVehicle = (req, res, next) => {
    const {
        registrationNumber,
        brand,
        model,
        year,
        type,
        transmission,
        dailyRate,
        mileage
    } = req.body;

    if (
        !registrationNumber ||
        !brand ||
        !model ||
        year === undefined ||
        !type ||
        !transmission ||
        dailyRate === undefined ||
        mileage === undefined
    ) {
        return res.status(400).json({
            success: false,
            message: "All required vehicle fields must be provided"
        });
    }

    if (typeof year !== "number" || year < 1900 || year > new Date().getFullYear() + 1) {
        return res.status(400).json({
            success: false,
            message: "Invalid vehicle year"
        });
    }

    if (!["Manual", "Automatic"].includes(transmission)) {
        return res.status(400).json({
            success: false,
            message: "Transmission must be either Manual or Automatic"
        });
    }

    if (typeof dailyRate !== "number" || dailyRate <= 0) {
        return res.status(400).json({
            success: false,
            message: "Daily rate must be a positive number"
        });
    }

    if (typeof mileage !== "number" || mileage < 0) {
        return res.status(400).json({
            success: false,
            message: "Mileage cannot be negative"
        });
    }

    next();
};

module.exports = {
    validateVehicle
};
