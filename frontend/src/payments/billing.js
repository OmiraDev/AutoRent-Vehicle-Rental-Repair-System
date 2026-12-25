// Convert LKR rupees into integer cents
export function cents(input) {
  const raw = String(input).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error(
      "Enter a positive amount with up to two decimal places."
    );
  }

  const [rupees, fraction = ""] = raw.split(".");

  const amount = Number(
    rupees + fraction.padEnd(2, "0")
  );

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("Invalid payment amount.");
  }

  return amount;
}

// Calculate booking balance using integer cents
export function balance(b, rows) {
  const sum = (status) =>
    rows
      .filter(
        (payment) =>
          payment.bookingId === b.id &&
          payment.status === status
      )
      .reduce(
        (total, payment) => total + payment.amount,
        0
      );

  const total = b.rental + b.late;
  const paid = sum("Recorded");
  const reserved = sum("Pending");

  return {
    ...b,
    total,
    paid,
    due: total - paid,
    reserved,
  };
}

// Validate payment before submission
export function validateDraft(data, bookings, rows, id) {
  const booking = bookings.find(
    (item) => item.id === data.bookingId
  );

  if (!booking) {
    throw new Error("Select a booking.");
  }

  if (booking.status !== "Approved") {
    throw new Error(
      "Payment requires an approved booking."
    );
  }

  if (
    !Number.isSafeInteger(data.amount) ||
    data.amount <= 0
  ) {
    throw new Error("Invalid payment amount.");
  }

  if (!["Advance", "Final"].includes(data.paymentType)) {
    throw new Error("Invalid payment type.");
  }

  if (
    data.paymentType === "Final" &&
    booking.rentalStatus !== "Completed"
  ) {
    throw new Error(
      "Final payment requires a completed rental."
    );
  }

  if (!["Cash", "Card", "Bank Transfer"].includes(data.method)) {
    throw new Error("Invalid payment method.");
  }

  const others = rows.filter(
    (payment) => payment.id !== id
  );

  const reference = data.reference?.trim().toUpperCase();

  if (!reference) {
    throw new Error("Payment reference is required.");
  }

  const duplicate = others.some(
    (payment) =>
      payment.reference.trim().toUpperCase() === reference
  );

  if (duplicate) {
    throw new Error("Payment reference already exists.");
  }

  const bill = balance(booking, others);

  if (bill.due <= 0) {
    throw new Error("Booking is already fully paid.");
  }

  if (data.amount > bill.due - bill.reserved) {
    throw new Error(
      "Payment exceeds the available balance."
    );
  }
}