import test from "node:test";
import assert from "node:assert/strict";
import { executePaymentAction } from "../src/payments/paymentActions.js";

const token = "test-token";
const id = "507f1f77bcf86cd799439011";

const payment = {
  bookingId: "507f1f77bcf86cd799439012",
  amount: 500000,
  paymentType: "Advance",
  method: "Cash",
  reference: "PAY001"
};

function mockRequest(t) {
  return t.mock.method(globalThis, "fetch", async () => {
    return Response.json({ success: true });
  });
}

test("Record payment action", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction(
    "Record", null, payment, token
  );

  const options = mock.mock.calls[0].arguments[1];

  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), payment);
});

test("Edit pending payment action", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction(
    "Edit", id, payment, token
  );

  const options = mock.mock.calls[0].arguments[1];

  assert.equal(options.method, "PATCH");
  assert.equal(JSON.parse(options.body).amount, 500000);
});

test("Delete payment action", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction(
    "Delete", id, {}, token
  );

  assert.equal(
    mock.mock.calls[0].arguments[1].method,
    "DELETE"
  );
});

test("Confirm payment action", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction(
    "Confirm", id, {}, token
  );

  assert.ok(
    mock.mock.calls[0].arguments[0].endsWith(
      `/${id}/confirm`
    )
  );
});

test("Void payment action", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction(
    "Void",
    id,
    { voidReason: "Incorrect amount" },
    token
  );

  const body = JSON.parse(
    mock.mock.calls[0].arguments[1].body
  );

  assert.equal(body.voidReason, "Incorrect amount");
});

test("Reject missing authentication", async (t) => {
  const mock = mockRequest(t);

  await assert.rejects(
    executePaymentAction("Record", null, payment, null),
    /Authentication required/
  );

  assert.equal(mock.mock.callCount(), 0);
});

test("Reject invalid payment operation", async (t) => {
  const mock = mockRequest(t);

  await assert.rejects(
    executePaymentAction("Invalid", id, {}, token),
    /Invalid payment operation/
  );

  assert.equal(mock.mock.callCount(), 0);
});

test("Record action excludes client-controlled payment date and status", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction("Record", null, {
    ...payment,
    paymentDate: "2026-12-25",
    date: "2026-12-25",
    status: "Recorded"
  }, token);

  const body = JSON.parse(
    mock.mock.calls[0].arguments[1].body
  );

  assert.deepEqual(body, payment);
});

test("Edit action excludes client-controlled payment date and status", async (t) => {
  const mock = mockRequest(t);

  await executePaymentAction("Edit", id, {
    ...payment,
    paymentDate: "2026-12-25",
    date: "2026-12-25",
    status: "Recorded"
  }, token);

  const body = JSON.parse(
    mock.mock.calls[0].arguments[1].body
  );

  assert.deepEqual(body, {
    amount: payment.amount,
    paymentType: payment.paymentType,
    method: payment.method,
    reference: payment.reference
  });
});
