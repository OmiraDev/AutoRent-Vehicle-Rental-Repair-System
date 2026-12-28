import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

let server;
let Payments;
let PaymentPage;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    plugins: [react()],
    appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null }
  });

  Payments = (await server.ssrLoadModule("/src/payments/Payments.jsx")).default;
  PaymentPage = (await server.ssrLoadModule("/src/pages/PaymentPage.jsx")).default;
});

after(async () => {
  await server?.close();
});

const bookings = [{
  id: "booking-test",
  vehicle: "Test vehicle",
  customer: "Test customer",
  status: "Approved",
  rentalStatus: "Completed",
  rental: 2500000,
  late: 0
}];

const records = [
  { id: "pending-test", bookingId: "booking-test", reference: "PENDING-TEST", paymentType: "Advance", method: "Cash", status: "Pending", amount: 200000 },
  { id: "recorded-test", bookingId: "booking-test", reference: "RECORDED-TEST", paymentType: "Advance", method: "Cash", status: "Recorded", amount: 500000 },
  { id: "voided-test", bookingId: "booking-test", reference: "VOIDED-TEST", paymentType: "Advance", method: "Cash", status: "Voided", amount: 100000 }
];

function renderPayments(role, props = {}) {
  return renderToStaticMarkup(createElement(Payments, {
    role, bookings, records, onAction: () => {}, ...props
  }));
}

function hasButton(html, label) {
  return html.includes(">" + label + "</button>");
}

test("Unauthenticated payment page requests sign-in", () => {
  const html = renderToStaticMarkup(createElement(PaymentPage, {}));
  assert.match(html, /Please sign in to access payments/);
});

test("Payment page rejects unsupported roles", () => {
  const html = renderToStaticMarkup(createElement(PaymentPage, {
    token: "test-only-token", role: "Guest"
  }));
  assert.match(html, /Access denied/);
});

test("Admin sees payment management actions", () => {
  const html = renderPayments("Admin");

  for (const label of ["+ Record payment", "Details", "Edit", "Confirm", "Delete", "Void", "Bill / receipt"]) {
    assert.ok(hasButton(html, label), label);
  }
});

test("Staff cannot delete payment drafts", () => {
  const html = renderPayments("Staff");

  for (const label of ["+ Record payment", "Edit", "Confirm", "Void"]) {
    assert.ok(hasButton(html, label), label);
  }

  assert.equal(hasButton(html, "Delete"), false);
});

test("Customer sees history and receipts without mutation actions", () => {
  const html = renderPayments("Customer");

  assert.match(html, /My payments/);
  assert.match(html, /RECORDED-TEST/);
  assert.ok(hasButton(html, "Bill / receipt"));

  for (const label of ["+ Record payment", "Record", "Edit", "Confirm", "Delete", "Void"]) {
    assert.equal(hasButton(html, label), false, label);
  }
});

test("Dashboard displays correct LKR balance and recorded amount", () => {
  const html = renderPayments("Admin");

  assert.match(html, /LKR 25,000/);
  assert.match(html, /LKR 5,000/);
  assert.match(html, /LKR 20,000/);
});

test("Empty dashboard disables recording and displays no-records state", () => {
  const html = renderPayments("Admin", {
    bookings: [],
    records: []
  });

  assert.match(html, /No records found/);
  assert.match(html, /<button[^>]*disabled[^>]*>\+ Record payment<\/button>/);
});
