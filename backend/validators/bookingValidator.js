function parseBookingDate(value) {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        throw new Error("Date must use YYYY-MM-DD format");
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value
    ) {
        throw new Error("Invalid booking date");
    }

    return date;
}

function validateBookingInput(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new Error("Invalid booking details");
    }


    const allowedFields = [
        "vehicleId",
        "startDate",
        "endDate"
    ];

    const fields = Object.keys(body);

    if (fields.some(field => !allowedFields.includes(field))) {
        throw new Error("Invalid booking fields");
    }


    if (
        typeof body.vehicleId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(body.vehicleId)
    ) {
        throw new Error("Invalid vehicle ID");
    }


    const startDate = parseBookingDate(body.startDate);
    const endDate = parseBookingDate(body.endDate);

    if (endDate <= startDate) {
        throw new Error("End date must be after start date");
    }


    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;

    const today = parseBookingDate(`${year}-${month}-${day}`);

    if (startDate < today) {
        throw new Error("Booking start date cannot be in the past");
    }


    return {
        vehicleId: body.vehicleId,
        startDate,
        endDate
    };
}

module.exports = {
    parseBookingDate,
    validateBookingInput
};