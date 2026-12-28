import test from "node:test";
import assert from "node:assert/strict";

import {
  cents,
  balance,
  validateDraft
} from "../src/payments/billing.js";

const booking = {
  id: "B001",
  status: "Approved",
  rentalStatus: "Active",
  rental: 1000000,
  late: 50000
};

const payment = {
  bookingId: "B001",
  amount: 200000,
  paymentType: "Advance",
  method: "Cash",
  reference: "PAY001"
};

test("Convert LKR into cents", () => {
  assert.equal(cents("10000"), 1000000);
});

test("Convert decimal currency correctly", () => {
  assert.equal(cents("1500.75"), 150075);
});

test("Reject negative amounts", () => {
  assert.throws(() => cents("-100"));
});

test("Reject zero amounts", () => {
  assert.throws(() => cents("0"));
});

test("Reject excessive decimal places", () => {
  assert.throws(() => cents("100.555"));
});

test("Calculate total bill with late fees", () => {
  const result = balance(booking, []);

  assert.equal(result.total, 1050000);
});

test("Calculate outstanding balance", () => {
  const result = balance(booking, [
    {
      ...payment,
      status: "Recorded"
    }
  ]);

  assert.equal(result.paid, 200000);
  assert.equal(result.due, 850000);
});

test("Ignore voided payments", () => {
  const result = balance(booking, [
    {
      ...payment,
      status: "Voided"
    }
  ]);

  assert.equal(result.paid, 0);
  assert.equal(result.due, 1050000);
});

test("Pending payments reserve funds", () => {
  const result = balance(booking, [
    {
      ...payment,
      status: "Pending"
    }
  ]);

  assert.equal(result.reserved, 200000);
  assert.equal(result.paid, 0);
});

test("Accept valid advance payment", () => {
  assert.doesNotThrow(() =>
    validateDraft(payment, [booking], [])
  );
});

test("Reject unapproved bookings", () => {
  assert.throws(
    () =>
      validateDraft(
        payment,
        [{ ...booking, status: "Pending" }],
        []
      ),
    /approved booking/i
  );
});

test("Reject overpayment", () => {
  assert.throws(
    () =>
      validateDraft(
        { ...payment, amount: 1100000 },
        [booking],
        []
      ),
    /exceeds/i
  );
});

test("Reject duplicate references", () => {
  assert.throws(
    () =>
      validateDraft(payment, [booking], [
        {
          ...payment,
          id: "P001",
          status: "Recorded"
        }
      ]),
    /already exists/i
  );
});

test("Reject final payment for active rental", () => {
  assert.throws(
    () =>
      validateDraft(
        { ...payment, paymentType: "Final" },
        [booking],
        []
      ),
    /completed rental/i
  );
});

test("Accept final payment for completed rental", () => {
  assert.doesNotThrow(() =>
    validateDraft(
      { ...payment, paymentType: "Final" },
      [{ ...booking, rentalStatus: "Completed" }],
      []
    )
  );
});

test("Reject invalid payment method", () => {
  assert.throws(
    () =>
      validateDraft(
        { ...payment, method: "Invalid" },
        [booking],
        []
      ),
    /invalid payment method/i
  );
});