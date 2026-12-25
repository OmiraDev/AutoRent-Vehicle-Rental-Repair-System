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