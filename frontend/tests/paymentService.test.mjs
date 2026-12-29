import test from "node:test";
import assert from "node:assert/strict";

import {
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
  confirmPayment,
  voidPayment,
  getPaymentBalance
} from "../src/services/paymentService.js";

const token = "test-token";

const paymentId = "507f1f77bcf86cd799439011";
const bookingId = "507f1f77bcf86cd799439012";

const base = "http://localhost:5000/api/payments";

const payload = {
  bookingId,
  amount: 500000,
  paymentType: "Advance",
  method: "Cash",
  reference: "PAY001"
};

function mockApi(t, status = 200, data = {}) {
  return t.mock.method(
    globalThis,
    "fetch",
    async () => {
      if (status === 204) {
        return new Response(null, { status });
      }

      return Response.json(data, { status });
    }
  );
}

test("Get all payments", async (t) => {
  const mock = mockApi(t, 200, [payload]);

  const result = await getPayments(token);

  assert.deepEqual(result, [payload]);
  assert.equal(mock.mock.calls[0].arguments[0], `${base}/`);
  assert.equal(
    mock.mock.calls[0].arguments[1].method,
    "GET"
  );
});

test("Get payment by ID", async (t) => {
  const mock = mockApi(t, 200, payload);

  const result = await getPaymentById(paymentId, token);

  assert.deepEqual(result, payload);
  assert.equal(
    mock.mock.calls[0].arguments[0],
    `${base}/${paymentId}`
  );
});

test("Create payment using POST", async (t) => {
  const mock = mockApi(t, 201, payload);

  await createPayment(payload, token);

  const options = mock.mock.calls[0].arguments[1];

  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), payload);
});

test("Update payment using PATCH", async (t) => {
  const mock = mockApi(t);

  await updatePayment(paymentId, payload, token);

  const options = mock.mock.calls[0].arguments[1];

  assert.equal(options.method, "PATCH");
});

test("Exclude restricted update fields", async (t) => {
  const mock = mockApi(t);

  await updatePayment(
    paymentId,
    {
      ...payload,
      status: "Recorded",
      paymentDate: "2026-12-25"
    },
    token
  );

  const body = JSON.parse(
    mock.mock.calls[0].arguments[1].body
  );

  assert.deepEqual(body, {
    amount: 500000,
    paymentType: "Advance",
    method: "Cash",
    reference: "PAY001"
  });
});

test("Delete pending payment", async (t) => {
  const mock = mockApi(t, 204);

  const result = await deletePayment(paymentId, token);

  assert.equal(result, null);
  assert.equal(
    mock.mock.calls[0].arguments[1].method,
    "DELETE"
  );
});

test("Confirm payment", async (t) => {
  const mock = mockApi(t);

  await confirmPayment(paymentId, token);

  assert.equal(
    mock.mock.calls[0].arguments[0],
    `${base}/${paymentId}/confirm`
  );

  assert.equal(
    mock.mock.calls[0].arguments[1].method,
    "PATCH"
  );
});

test("Void payment with reason", async (t) => {
  const mock = mockApi(t);

  await voidPayment(
    paymentId,
    "Incorrect payment amount",
    token
  );

  assert.equal(
    mock.mock.calls[0].arguments[0],
    `${base}/${paymentId}/void`
  );

  const body = JSON.parse(
    mock.mock.calls[0].arguments[1].body
  );

  assert.equal(
    body.voidReason,
    "Incorrect payment amount"
  );
});

test("Retrieve booking balance", async (t) => {
  const mock = mockApi(t, 200, {
    remainingBalance: 5000
  });

  const result = await getPaymentBalance(
    bookingId,
    token
  );

  assert.equal(result.remainingBalance, 5000);

  assert.equal(
    mock.mock.calls[0].arguments[0],
    `${base}/balance/${bookingId}`
  );
});

test("Include authorization header", async (t) => {
  const mock = mockApi(t);

  await getPayments(token);

  const headers = mock.mock.calls[0].arguments[1].headers;

  assert.equal(
    headers.Authorization,
    `Bearer ${token}`
  );
});

test("Reject missing authentication token", async (t) => {
  const mock = mockApi(t);

  await assert.rejects(
    getPayments(null),
    /Authentication required/
  );

  assert.equal(mock.mock.callCount(), 0);
});

test("Handle unauthorized response", async (t) => {
  mockApi(t, 401, {
    message: "Unauthorized"
  });

  await assert.rejects(
    getPayments(token),
    { status: 401, message: "Unauthorized" }
  );
});

test("Handle duplicate payment reference", async (t) => {
  mockApi(t, 409, {
    message: "Duplicate payment reference"
  });

  await assert.rejects(
    createPayment(payload, token),
    { status: 409, message: "Duplicate payment reference" }
  );
});

test("Handle internal server error", async (t) => {
  mockApi(t, 500, {
    message: "Internal server error"
  });

  await assert.rejects(
    getPayments(token),
    { status: 500, message: "Internal server error" }
  );
});

import { test as receiptTest } from "node:test";
import receiptAssert from "node:assert/strict";
import { getPaymentReceipt as requestReceipt } from "../src/services/paymentService.js";

const receiptBookingId = "507f1f77bcf86cd799439011";

function receiptFixture() {
    return {
        currency: "LKR",
        unit: "cents",
        booking: {
            id: receiptBookingId,
            rental: 1000000,
            late: 50000
        },
        records: [{
            id: paymentId,
            bookingId: receiptBookingId,
            amount: 200000,
            status: "Recorded",
            paymentType: "Advance",
            method: "Cash",
            reference: "RECEIPT-001",
            date: "2026-12-28T10:00:00.000Z"
        }],
        totals: {
            rental: 1000000,
            late: 50000,
            billed: 1050000,
            paid: 200000,
            outstanding: 850000
        }
    };
}

receiptTest("Retrieve receipt using authenticated GET", async (t) => {
    t.mock.method(globalThis, "fetch", async (url, options) => {
        receiptAssert.equal(
            new URL(url).pathname,
            `/api/payments/receipt/${receiptBookingId}`
        );

        receiptAssert.equal(options.method, "GET");

        receiptAssert.equal(
            options.headers.Authorization,
            "Bearer test-token"
        );

        return Response.json(receiptFixture());
    });

    const receipt = await requestReceipt(
        receiptBookingId,
        "test-token"
    );

    receiptAssert.equal(receipt.totals.outstanding, 850000);
});

receiptTest("Reject unauthenticated receipt requests", async () => {
    await receiptAssert.rejects(
        requestReceipt(receiptBookingId),
        /Authentication required/
    );
});

receiptTest("Handle receipt API permission errors", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
        Response.json(
            { message: "Access denied" },
            { status: 403 }
        )
    );

    await receiptAssert.rejects(
        requestReceipt(receiptBookingId, "test-token"),
        { status: 403, message: "Access denied" }
    );
});

receiptTest("Reject unexpected receipt currency", async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
        Response.json({
            ...receiptFixture(),
            currency: "USD"
        })
    );

    await receiptAssert.rejects(
        requestReceipt(receiptBookingId, "test-token"),
        /Unexpected receipt currency/
    );
});

receiptTest("Reject inconsistent receipt totals", async (t) => {
    const fixture = receiptFixture();
    fixture.totals.outstanding = 1;

    t.mock.method(globalThis, "fetch", async () =>
        Response.json(fixture)
    );

    await receiptAssert.rejects(
        requestReceipt(receiptBookingId, "test-token"),
        /Invalid receipt totals/
    );
});

receiptTest("Reject payment records from another booking", async (t) => {
    const fixture = receiptFixture();
    fixture.records[0].bookingId = "other-booking";

    t.mock.method(globalThis, "fetch", async () =>
        Response.json(fixture)
    );

    await receiptAssert.rejects(
        requestReceipt(receiptBookingId, "test-token"),
        /Invalid receipt payment history/
    );
});

import { getPaymentDashboard } from "../src/services/paymentService.js";

function dashboardFixture() {
  return {
    currency: "LKR",
    unit: "cents",
    bookings: [{
      id: bookingId,
      rental: 2500000,
      late: 100000,
      status: "Approved",
      rentalStatus: "Completed"
    }],
    records: [{
      ...payload,
      id: paymentId,
      status: "Recorded",
      date: "2026-12-28T10:00:00.000Z"
    }]
  };
}

test("Retrieve valid payment dashboard", async (t) => {
  const fixture = dashboardFixture();
  const mock = mockApi(t, 200, fixture);
  assert.deepEqual(await getPaymentDashboard(token), fixture);
  assert.equal(mock.mock.calls[0].arguments[0], base + "/dashboard");
  assert.equal(mock.mock.calls[0].arguments[1].headers.Authorization, "Bearer " + token);
});

test("Accept empty payment dashboard", async (t) => {
  const fixture = {
    currency: "LKR",
    unit: "cents",
    bookings: [],
    records: []
  };
  mockApi(t, 200, fixture);
  assert.deepEqual(await getPaymentDashboard(token), fixture);
});

const invalidDashboardCases = [
  ["Reject incorrect dashboard currency unit", data => { data.unit = "rupees"; }, /Unexpected payment currency/],
  ["Reject fractional booking charges", data => { data.bookings[0].rental = 10.5; }, /Invalid dashboard booking charges/],
  ["Reject duplicate booking IDs", data => { data.bookings.push({ ...data.bookings[0] }); }, /Invalid dashboard booking charges/],
  ["Reject records with an unknown booking", data => { data.records[0].bookingId = "unknown"; }, /Invalid dashboard payment records/],
  ["Reject zero payment amounts", data => { data.records[0].amount = 0; }, /Invalid dashboard payment records/],
  ["Reject duplicate payment record IDs", data => { data.records.push({ ...data.records[0] }); }, /Invalid dashboard payment records/],
  ["Reject recorded payment exceeding bill", data => { data.records[0].amount = 2600001; }, /Recorded payments exceed the booking bill/],
  ["Reject invalid dashboard payment date", data => { data.records[0].date = "invalid"; }, /Invalid dashboard payment records/]
];

for (const [name, mutate, error] of invalidDashboardCases) {
  test(name, async (t) => {
    const fixture = dashboardFixture();
    mutate(fixture);
    mockApi(t, 200, fixture);
    await assert.rejects(getPaymentDashboard(token), error);
  });
}

const invalidReceiptCases = [
  ["Reject duplicate receipt record IDs", data => {
    data.records.push({ ...data.records[0] });
    data.totals.paid = 400000;
    data.totals.outstanding = 650000;
  }, /Invalid receipt payment history/],
  ["Reject invalid receipt payment status", data => {
    data.records[0].status = "Unknown";
    data.totals.paid = 0;
    data.totals.outstanding = data.totals.billed;
  }, /Invalid receipt payment history/],
  ["Reject inconsistent receipt booking charges", data => {
    data.booking.rental += 100;
  }, /Invalid receipt totals/],
  ["Reject invalid receipt payment method", data => {
    data.records[0].method = "Unknown";
  }, /Invalid receipt payment history/],
  ["Reject invalid receipt payment type", data => {
    data.records[0].paymentType = "Unknown";
  }, /Invalid receipt payment history/],
  ["Reject missing receipt reference", data => {
    data.records[0].reference = "";
  }, /Invalid receipt payment history/],
  ["Reject invalid receipt payment date", data => {
    data.records[0].date = "invalid";
  }, /Invalid receipt payment history/],
  ["Reject null receipt record", data => {
    data.records.push(null);
  }, /Invalid receipt payment history/]
];

for (const [name, mutate, expected] of invalidReceiptCases) {
  test(name, async (t) => {
    const fixture = receiptFixture();
    mutate(fixture);
    mockApi(t, 200, fixture);
    await assert.rejects(
      requestReceipt(receiptBookingId, token),
      expected
    );
  });
}

test("Receipt retains pending and voided history without counting it as paid", async (t) => {
  const fixture = receiptFixture();
  fixture.records.push(
    { ...fixture.records[0], id: "pending", reference: "PENDING-001", status: "Pending" },
    { ...fixture.records[0], id: "voided", reference: "VOIDED-001", status: "Voided" }
  );
  mockApi(t, 200, fixture);

  const result = await requestReceipt(receiptBookingId, token);

  assert.equal(result.records.length, 3);
  assert.equal(result.totals.paid, 200000);
});

const sharedValidationCases = [
  ["Reject null dashboard payment record", data => {
    data.records.push(null);
  }, /Invalid dashboard payment records/],
  ["Reject invalid dashboard payment method", data => {
    data.records[0].method = "Unknown";
  }, /Invalid dashboard payment records/],
  ["Reject invalid dashboard payment type", data => {
    data.records[0].paymentType = "Unknown";
  }, /Invalid dashboard payment records/],
  ["Reject invalid dashboard payment status", data => {
    data.records[0].status = "Unknown";
  }, /Invalid dashboard payment records/],
  ["Reject missing dashboard payment reference", data => {
    data.records[0].reference = "";
  }, /Invalid dashboard payment records/],
  ["Reject unsafe accumulated pending amounts", data => {
    data.records[0].status = "Pending";
    data.records[0].amount = Number.MAX_SAFE_INTEGER;
    data.records.push({
      ...data.records[0], id: "extra", reference: "EXTRA", amount: 1
    });
  }, /Invalid dashboard payment totals/]
];

for (const [name, mutate, expected] of sharedValidationCases) {
  test(name, async (t) => {
    const fixture = dashboardFixture();
    mutate(fixture);
    mockApi(t, 200, fixture);
    await assert.rejects(getPaymentDashboard(token), expected);
  });
}
