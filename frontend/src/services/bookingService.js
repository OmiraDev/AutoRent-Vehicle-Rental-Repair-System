const API_BASE = (
    import.meta.env?.VITE_API_URL ||
    "http://localhost:5000/api"
).replace(/\/+$/, "");

const BOOKINGS_URL = `${API_BASE}/bookings`;

function bookingPath(id) {
    if (
        typeof id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(id)
    ) {
        throw new Error("Invalid booking ID");
    }

    return `/${encodeURIComponent(id)}`;
}

async function bookingRequest(
    endpoint,
    method,
    token,
    body,
    signal
) {
    if (
        typeof token !== "string" ||
        !token.trim()
    ) {
        const error = new Error("Authentication required");
        error.status = 401;
        throw error;
    }

    const response = await fetch(
        `${BOOKINGS_URL}${endpoint}`,
        {
            method,
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
                ...(body !== undefined && {
                    "Content-Type": "application/json"
                })
            },
            body: body !== undefined
                ? JSON.stringify(body)
                : undefined,
            signal
        }
    );

    if (response.status === 204 && method === "DELETE") {
        return null;
    }

    const result = await response.json().catch(() => null);

    if (!response.ok || result?.success !== true) {
        const error = new Error(
            result?.message ||
            `Booking request failed (${response.status})`
        );

        error.status = response.status;
        error.errors = result?.errors;

        throw error;
    }

    return result;
}

// Retrieve paginated bookings
export async function getBookings(
    { page = 1, limit = 20 } = {},
    token,
    signal
) {
    const query = new URLSearchParams({
        page: String(page),
        limit: String(limit)
    });

    return bookingRequest(
        `?${query}`,
        "GET",
        token,
        undefined,
        signal
    );
}

// Retrieve booking details
export async function getBookingById(id, token, signal) {
    return bookingRequest(
        bookingPath(id),
        "GET",
        token,
        undefined,
        signal
    );
}

// Check availability and server-calculated price
export async function checkBookingAvailability(
    { vehicleId, startDate, endDate },
    token,
    signal
) {
    const query = new URLSearchParams({
        vehicleId,
        startDate,
        endDate
    });

    return bookingRequest(
        `/availability?${query}`,
        "GET",
        token,
        undefined,
        signal
    );
}

// Create a booking using only permitted fields
export async function createBooking(
    { vehicleId, startDate, endDate },
    token
) {
    return bookingRequest(
        "",
        "POST",
        token,
        { vehicleId, startDate, endDate }
    );
}

// Update pending booking dates
export async function updateBookingDates(
    id,
    { startDate, endDate },
    token
) {
    return bookingRequest(
        bookingPath(id),
        "PATCH",
        token,
        { startDate, endDate }
    );
}

// Approve, reject or cancel a booking
export async function updateBookingStatus(
    id,
    status,
    token
) {
    if (!["Approved", "Rejected", "Cancelled"].includes(status)) {
        throw new Error("Invalid booking status");
    }

    return bookingRequest(
        `${bookingPath(id)}/status`,
        "PATCH",
        token,
        { status }
    );
}

// Cancel a booking
export async function cancelBooking(id, token) {
    return updateBookingStatus(
        id,
        "Cancelled",
        token
    );
}

// Delete an eligible booking
export async function deleteBooking(id, token) {
    return bookingRequest(
        bookingPath(id),
        "DELETE",
        token
    );
}
