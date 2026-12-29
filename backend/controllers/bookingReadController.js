const Booking = require("../models/Booking");

function validateAccess(req, res) {
    const userId = String(
        req.user?._id ?? req.user?.id ?? ""
    );

    if (!/^[a-fA-F0-9]{24}$/.test(userId)) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });

        return null;
    }

    const role = req.user.role;

    if (!["Customer", "Staff", "Admin"].includes(role)) {
        res.status(403).json({
            success: false,
            message: "Access denied"
        });

        return null;
    }

    return { userId, role };
}

// Build an ownership-based database filter
function buildBookingFilter(user) {
    if (user.role === "Customer") {
        return {
            customerId: user.userId
        };
    }

    return {};
}

// GET /api/bookings
async function getBookings(req, res) {
    const user = validateAccess(req, res);

    if (!user) {
        return;
    }

    const pageInput = req.query.page ?? "1";
    const limitInput = req.query.limit ?? "20";

    if (
        typeof pageInput !== "string" ||
        typeof limitInput !== "string" ||
        !/^\d+$/.test(pageInput) ||
        !/^\d+$/.test(limitInput)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid pagination parameters"
        });
    }

    const page = Number(pageInput);
    const limit = Number(limitInput);

    if (
        !Number.isSafeInteger(page) ||
        !Number.isSafeInteger(limit) ||
        page < 1 ||
        page > 10000 ||
        limit < 1 ||
        limit > 100
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid pagination parameters"
        });
    }

    try {
        const filter = buildBookingFilter(user);

        const bookings = await Booking.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit + 1)
            .lean();

        const hasNextPage = bookings.length > limit;

        return res.status(200).json({
            success: true,
            message: "Bookings retrieved successfully",
            data: bookings.slice(0, limit),
            pagination: {
                page,
                limit,
                hasNextPage
            }
        });

    } catch (error) {
        console.error("Booking retrieval failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve bookings"
        });
    }
}

// GET /api/bookings/:id
async function getBookingById(req, res) {
    const user = validateAccess(req, res);

    if (!user) {
        return;
    }

    const bookingId = req.params.id;

    if (
        typeof bookingId !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(bookingId)
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid booking ID"
        });
    }

    try {
        const filter = {
            _id: bookingId,
            ...buildBookingFilter(user)
        };

        const booking = await Booking.findOne(filter).lean();

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking retrieved successfully",
            data: booking
        });

    } catch (error) {
        console.error("Booking retrieval failed:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve booking"
        });
    }
}

module.exports = {
    getBookings,
    getBookingById
};
