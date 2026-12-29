import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { writeFile, rm, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

// Optional browser regression test.
// Uses an isolated Playwright installation and temporary test fixtures.
// Never mounted in the production application.

const root = fileURLToPath(new URL("../", import.meta.url));
const toolDir = process.env.PAYMENT_BROWSER_TOOL_DIR;
const evidence = process.env.PAYMENT_BROWSER_EVIDENCE;

assert.ok(toolDir && evidence, "Set browser tool and evidence directories");

const { chromium } = createRequire(
  join(toolDir, "package.json")
)("playwright");

const name = "payment-browser-fixture-" + randomUUID();
const html = join(root, "tests", name + ".html");
const jsx = join(root, "tests", name + ".jsx");

let server;
let browser;

const passed = label => console.log("PASS: " + label);

try {
  await mkdir(evidence, { recursive: true });

  await writeFile(html, `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Payment browser test fixture</title></head>
<body>
<aside id="test-shell">TEST NAVIGATION</aside>
<div id="root"></div>
<script type="module" src="./${name}.jsx"></script>
</body>
</html>`);

  await writeFile(jsx, `import React from "react";
import { createRoot } from "react-dom/client";
import PaymentPage from "../src/pages/PaymentPage.jsx";

const role = new URLSearchParams(location.search).get("role") || "Admin";

createRoot(document.getElementById("root")).render(
  <PaymentPage
    role={role}
    token={role === "Anonymous" ? undefined : "browser-test-token"}
  />
);`);

  process.env.VITE_API_URL = "/api";

  server = await createServer({
    root,
    configFile: false,
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 0,
      hmr: false
    }
  });

  await server.listen();

  if (process.env.PAYMENT_BROWSER_USE_BUNDLED === "1") {
    browser = await chromium.launch({ headless: true });
  } else {
    try {
      browser = await chromium.launch({
        channel: "chrome",
        headless: true
      });
    } catch {
      browser = await chromium.launch({
        channel: "msedge",
        headless: true
      });
    }
  }

  const page = await browser.newPage();
  page.setDefaultTimeout(15000);

  const errors = [];

  page.on("pageerror", error => errors.push(error.message));

  const booking = {
    id: "audit-booking",
    vehicle: "Browser Test Vehicle",
    customer: "Test customer",
    status: "Approved",
    rentalStatus: "Completed",
    rental: 100000,
    late: 10000,
    startDate: "2027-01-10T00:00:00.000Z",
    endDate: "2027-01-12T00:00:00.000Z",
    pickupDate: "2027-01-10T00:00:00.000Z",
    expectedReturnDate: "2027-01-12T00:00:00.000Z",
    actualReturnDate: "2027-01-12T20:00:00.000Z"
  };

  const records = [];
  const mutations = [];
  let failDashboard = false;

  await page.route("**/api/payments/**", async route => {
    const request = route.request();
    const method = request.method();

    const path = new URL(request.url()).pathname
      .replace("/api/payments", "");

    const reply = (body, status = 200) =>
      route.fulfill({ status, json: body });

    try {
      assert.equal(
        request.headers().authorization,
        "Bearer browser-test-token"
      );

      if (path === "/dashboard") {
        if (failDashboard) {
          failDashboard = false;
          return reply({ message: "Test network error" }, 500);
        }

        return reply({
          currency: "LKR",
          unit: "cents",
          bookings: [booking],
          records
        });
      }

      if (path === "/receipt/" + booking.id) {
        const paid = records
          .filter(p => p.status === "Recorded")
          .reduce((n, p) => n + p.amount, 0);

        return reply({
          currency: "LKR",
          unit: "cents",
          booking,
          records,
          totals: {
            rental: 100000,
            late: 10000,
            billed: 110000,
            paid,
            outstanding: 110000 - paid
          }
        });
      }

      const payload = request.postDataJSON();

      mutations.push({ method, path, payload });

      if (method === "POST" && path === "/") {
        records.push({
          ...payload,
          id: randomUUID(),
          status: "Pending",
          date: "2026-12-28T10:00:00.000Z"
        });

        return reply({ message: "Created" }, 201);
      }

      const [, id, action] = path.split("/");
      const index = records.findIndex(p => p.id === id);

      assert.ok(index >= 0, "Unknown test payment");

      if (method === "PATCH" && action === "confirm") {
        records[index].status = "Recorded";
      } else if (method === "PATCH" && action === "void") {
        records[index].status = "Voided";
        records[index].voidReason = payload.voidReason;
      } else if (method === "PATCH" && !action) {
        Object.assign(records[index], payload);
      } else if (method === "DELETE" && !action) {
        records.splice(index, 1);
      } else {
        throw new Error("Unexpected test request");
      }

      return reply({ message: "Updated" });

    } catch (error) {
      errors.push(error.message);
      return reply({ message: "Browser test fixture failure" }, 500);
    }
  });

  const port = server.httpServer.address().port;

  const url = role =>
    `http://127.0.0.1:${port}/tests/${name}.html?role=${role}`;

  const button = label =>
    page.getByRole("button", { name: label, exact: true });

  const row = reference =>
    page.locator("tr").filter({ hasText: reference });

  const field = name =>
    page.locator(`dialog[open] [name="${name}"]`);

  const notice = text =>
    page.getByText(text, { exact: true }).waitFor();

  await page.goto(url("Admin"));

  await page.getByRole("heading", {
    name: "Payments & billing"
  }).waitFor();

  await button("+ Record payment").click();
  await field("amount").fill("1500");
  await field("reference").fill("AUDIT-001");
  await button("Save pending payment").click();

  await notice("Payment exceeds the available balance.");

  assert.equal(mutations.length, 0);

  passed("Overpayment rejected before submitting request");

  await field("amount").fill("250.50");
  await button("Save pending payment").click();
  await row("AUDIT-001").waitFor();

  assert.equal(mutations[0].payload.amount, 25050);
  assert.equal(mutations[0].payload.paymentType, "Final");
  assert.equal(records[0].status, "Pending");

  passed("Create draft and convert LKR to integer cents");

  await row("AUDIT-001").getByRole("button", {
    name: "Edit", exact: true
  }).click();

  await field("amount").fill("300");
  await button("Save pending payment").click();
  await notice("Pending payment saved.");

  assert.equal(records[0].amount, 30000);

  passed("Edit pending payment");

  await row("AUDIT-001").getByRole("button", {
    name: "Confirm", exact: true
  }).click();

  await button("Confirm payment").click();
  await notice("Payment recorded.");

  assert.equal(records[0].status, "Recorded");
  assert.match(await page.locator(".stats").innerText(), /LKR 800/);

  passed("Confirm payment and refresh outstanding balance");

  await page.getByLabel("Search records").fill("not-found");
  await notice("No records found");

  await page.getByLabel("Search records").fill("AUDIT-001");
  await row("AUDIT-001").waitFor();

  await page.getByLabel("Filter status").selectOption("Pending");
  await notice("No records found");

  await page.getByLabel("Filter status").selectOption("Recorded");
  await row("AUDIT-001").waitFor();

  passed("Search and status filtering");
  await page.screenshot({
  path: join(evidence, "Admin-Payments.png"),
  fullPage: true
});

  await button("Bill / receipt").click();
  await button("Print receipt").waitFor();
  await button("Print receipt").scrollIntoViewIfNeeded();

assert.ok(
  await button("Print receipt").isVisible()
);

passed("Receipt print button accessible after scrolling");
  const receiptText = await page.locator("dialog[open]").innerText();

assert.match(receiptText, /Booking start\s+10\/01\/2027/);
assert.match(receiptText, /Booking end\s+12\/01\/2027/);
assert.match(receiptText, /Pickup date\s+10\/01\/2027/);
assert.match(receiptText, /Expected return\s+12\/01\/2027/);
assert.match(receiptText, /Actual return\s+13\/01\/2027/);

  assert.match(
    await page.locator("dialog[open]").innerText(),
    /LKR 800/
  );
  await page.screenshot({
  path: join(evidence, "Bill-Receipt.png")
});
  await page.emulateMedia({ media: "print" });

  assert.equal(await page.locator("#test-shell").isVisible(), false);
  assert.equal(await page.locator(".page-head").isVisible(), false);
  assert.equal(await page.locator("dialog.printBill[open]").isVisible(), true);
  assert.equal(await page.locator("dialog.printBill button").first().isVisible(), false);

  await page.pdf({
    path: join(evidence, "PaymentReceipt-BrowserTest.pdf"),
    format: "A4",
    printBackground: true
  });

  await page.emulateMedia({ media: "screen" });
  await button("Close").click();

  passed("Receipt API and print media hide navigation and controls");

  await row("AUDIT-001").getByRole("button", {
    name: "Void", exact: true
  }).click();

  await field("voidReason").fill("Browser regression test");
  await button("Void payment").click();
  await notice("Payment voided.");

  assert.equal(records[0].status, "Voided");

  await page.getByLabel("Filter status").selectOption("Voided");
  await row("AUDIT-001").waitFor();

  passed("Void and preserve payment history");

  await page.getByLabel("Filter status").selectOption("All");
  await page.getByLabel("Search records").fill("");

  await button("+ Record payment").click();
  await field("amount").fill("20");
  await field("reference").fill("AUDIT-DELETE");
  await button("Save pending payment").click();

  await row("AUDIT-DELETE").getByRole("button", {
    name: "Delete", exact: true
  }).click();

  await button("Delete payment").click();
  await notice("Draft deleted.");

  assert.equal(
    records.some(p => p.reference === "AUDIT-DELETE"),
    false
  );

  passed("Delete pending payment only");

  records.push({
    ...records[0],
    id: randomUUID(),
    reference: "AUDIT-PENDING",
    status: "Pending",
    amount: 1000
  });

  await page.goto(url("Staff"));
  await row("AUDIT-PENDING").waitFor();

  assert.equal(await button("Delete").count(), 0);

  passed("Staff cannot see delete action");

  await page.goto(url("Customer"));

  await page.getByRole("heading", {
    name: "My payments"
  }).waitFor();

  for (const label of [
    "+ Record payment", "Record", "Edit", "Confirm", "Void", "Delete"
  ]) {
    assert.equal(await button(label).count(), 0);
  }

  passed("Customer sees read-only payment UI");
  await page.screenshot({
  path: join(evidence, "Customer-Payments.png"),
  fullPage: true
});
    await page.goto(url("Admin"));

  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });

    await page.getByRole("heading", {
      name: "Payments & billing"
    }).waitFor();

    const fits = await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth
    );

    assert.ok(fits, `Page overflow at ${width}px`);

    passed(`Responsive layout at ${width}px`);
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  failDashboard = true;

  await page.goto(url("Admin"));
  await notice("Test network error");
  await button("Reload payments").click();

  await page.getByRole("heading", {
    name: "Payments & billing"
  }).waitFor();

  passed("Dashboard error and retry");

  await page.goto(url("Anonymous"));
  await notice("Please sign in to access payments.");

  passed("Anonymous sign-in state");

  assert.deepEqual(errors, []);

  console.log("ALL BROWSER FIXTURE CHECKS PASSED");

} finally {
  await browser?.close();
  await server?.close();
  await rm(html, { force: true });
  await rm(jsx, { force: true });
}
