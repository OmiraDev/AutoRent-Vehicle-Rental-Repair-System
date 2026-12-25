// Payment amounts are integer cents. Only the UI accepts decimal rupees.
export function cents(input) {
  const raw = String(input).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw))
    throw Error("Enter a positive amount with up to two decimal places.");
  const [r, f = ""] = raw.split(".");
  const n = Number(r + f.padEnd(2, "0"));
  if (!Number.isSafeInteger(n) || n <= 0) throw Error("Invalid amount.");
  return n;
}
export function balance(b, rows) {
  const sum = (s) =>
    rows
      .filter((p) => p.bookingId === b.id && p.status === s)
      .reduce((n, p) => n + p.amount, 0);
  const total = b.rental + b.late,
    paid = sum("Recorded");
  return { ...b, total, paid, due: total - paid, reserved: sum("Pending") };
}
export function validateDraft(data, bookings, rows, id) {
  const b = bookings.find((x) => x.id === data.bookingId);
  if (!b) throw Error("Select a booking.");
  const others = rows.filter((p) => p.id !== id);
  const bill = balance(b, others);
  if (data.paymentType !== (b.status === "Completed" ? "Final" : "Advance"))
    throw Error(
      "Use Advance for confirmed bookings and Final after rental completion.",
    );
  if (
    !data.reference.trim() ||
    others.some(
      (p) => p.reference.toUpperCase() === data.reference.trim().toUpperCase(),
    )
  )
    throw Error("Enter a unique payment reference.");
  if (data.amount > bill.due - bill.reserved)
    throw Error("Amount exceeds balance after pending drafts.");
}
