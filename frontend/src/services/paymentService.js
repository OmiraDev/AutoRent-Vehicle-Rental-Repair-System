const API_BASE =
    import.meta.env?.VITE_API_URL || "http://localhost:5000/api";

const PAYMENTS_URL = `${API_BASE}/payments`;

// Handle API requests and responses
async function paymentRequest(
    endpoint,
    method = "GET",
    token,
    body
) {
    if (!token) {
        throw new Error("Authentication required");
    }

    const response = await fetch(`${PAYMENTS_URL}${endpoint}`, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(body && {
                "Content-Type": "application/json",
            }),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok || data === null) {
        const error = new Error(
            data?.message || `Request failed (${response.status})`
        );

        error.status = response.status;
        error.errors = data?.errors;

        throw error;
    }

    return data;
}

// Get all payments
export async function getPayments(token) {
    return paymentRequest("/", "GET", token);
}

// Get payment by ID
export async function getPaymentById(id, token) {
    return paymentRequest(`/${encodeURIComponent(id)}`, "GET", token);
}

// Create pending payment
export async function createPayment(payload, token) {
    return paymentRequest("/", "POST", token, payload);
}

// Update pending payment
export async function updatePayment(id, payload, token) {
    const {
        amount,
        paymentType,
        method,
        reference
    } = payload;

    const allowedFields = {
        amount,
        paymentType,
        method,
        reference
    };

    return paymentRequest(
        `/${encodeURIComponent(id)}`,
        "PATCH",
        token,
        allowedFields
    );
}

// Delete pending payment
export async function deletePayment(id, token) {
    return paymentRequest(
        `/${encodeURIComponent(id)}`,
        "DELETE",
        token
    );
}

// Confirm payment
export async function confirmPayment(id, token) {
    return paymentRequest(
        `/${encodeURIComponent(id)}/confirm`,
        "PATCH",
        token
    );
}

// Void recorded payment
export async function voidPayment(id, voidReason, token) {
    return paymentRequest(
        `/${encodeURIComponent(id)}/void`,
        "PATCH",
        token,
        { voidReason }
    );
}

// Get booking balance
export async function getPaymentBalance(bookingId, token) {
    return paymentRequest(
        `/balance/${encodeURIComponent(bookingId)}`,
        "GET",
        token
    );
}

// Retrieve payment dashboard data from Express API
export async function getPaymentDashboard(token) {
  const data = await paymentRequest("/dashboard", "GET", token);

  if (data?.currency !== "LKR" || data?.unit !== "cents") {
    throw new Error("Unexpected payment currency.");
  }

  if (!Array.isArray(data.bookings) || !Array.isArray(data.records)) {
    throw new Error("Invalid payment dashboard response.");
  }

  const isId = value =>
    typeof value === "string" && value.trim().length > 0;

  const bills = new Map();
  let totalBilled = 0;

  for (const booking of data.bookings) {
    if (!booking || !isId(booking.id) || bills.has(booking.id) ||
        !Number.isSafeInteger(booking.rental) || booking.rental < 0 ||
        !Number.isSafeInteger(booking.late) || booking.late < 0) {
      throw new Error("Invalid dashboard booking charges.");
    }

    const total = booking.rental + booking.late;
    totalBilled += total;

    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(totalBilled)) {
      throw new Error("Invalid dashboard booking charges.");
    }

    bills.set(booking.id, { total, paid: 0, pending: 0 });
  }

  const recordIds = new Set();

  for (const record of data.records) {
    if (!record || !isId(record.id) || recordIds.has(record.id) ||
        !bills.has(record.bookingId) || !isId(record.reference) ||
        !Number.isSafeInteger(record.amount) || record.amount <= 0 ||
        !["Pending", "Recorded", "Voided"].includes(record.status) ||
        !["Advance", "Final"].includes(record.paymentType) ||
        !["Cash", "Card", "Bank Transfer"].includes(record.method) ||
        (record.date != null &&
          (typeof record.date !== "string" ||
           !Number.isFinite(Date.parse(record.date))))) {
      throw new Error("Invalid dashboard payment records.");
    }

    recordIds.add(record.id);
    const bill = bills.get(record.bookingId);

    if (record.status === "Recorded") {
      bill.paid += record.amount;
    } else if (record.status === "Pending") {
      bill.pending += record.amount;
    }

    if (!Number.isSafeInteger(bill.paid) ||
        !Number.isSafeInteger(bill.pending)) {
      throw new Error("Invalid dashboard payment totals.");
    }

    if (bill.paid > bill.total) {
      throw new Error("Recorded payments exceed the booking bill.");
    }
  }

  return data;
}


// Retrieve an authorized receipt from the backend.
export async function getPaymentReceipt(bookingId, token) {
    const data = await paymentRequest(
        `/receipt/${encodeURIComponent(bookingId)}`,
        "GET",
        token
    );

    if (
        data?.currency !== "LKR" ||
        data?.unit !== "cents"
    ) {
        throw new Error("Unexpected receipt currency.");
    }

    if (
        data.booking?.id !== String(bookingId) ||
        !Array.isArray(data.records) ||
        !data.totals
    ) {
        throw new Error("Invalid payment receipt response.");
    }

    const totals = data.totals;

    const fields = [
        "rental",
        "late",
        "billed",
        "paid",
        "outstanding"
    ];

    if (
        fields.some(field =>
            !Number.isSafeInteger(totals[field]) ||
            totals[field] < 0
        ) ||
        totals.billed !== totals.rental + totals.late ||
        totals.outstanding !== totals.billed - totals.paid
    ) {
        throw new Error("Invalid receipt totals.");
    }

    if (
        data.booking.rental !== totals.rental ||
        data.booking.late !== totals.late
    ) {
        throw new Error("Invalid receipt totals.");
    }

    const isText = value =>
        typeof value === "string" && value.trim().length > 0;

    const recordIds = new Set();
    let recordedTotal = 0;

    for (const record of data.records) {
        if (
            !record ||
            !isText(record.id) ||
            recordIds.has(record.id) ||
            record.bookingId !== String(bookingId) ||
            !Number.isSafeInteger(record.amount) ||
            record.amount <= 0 ||
            !isText(record.reference) ||
            !["Pending", "Recorded", "Voided"].includes(record.status) ||
            !["Advance", "Final"].includes(record.paymentType) ||
            !["Cash", "Card", "Bank Transfer"].includes(record.method) ||
            (record.date != null &&
                (typeof record.date !== "string" ||
                    !Number.isFinite(Date.parse(record.date))))
        ) {
            throw new Error("Invalid receipt payment history.");
        }

        recordIds.add(record.id);

        if (record.status === "Recorded") {
            recordedTotal += record.amount;
        }
    }

    if (!Number.isSafeInteger(recordedTotal) || recordedTotal !== totals.paid) {
        throw new Error("Invalid receipt totals.");
    }

    return data;
}
