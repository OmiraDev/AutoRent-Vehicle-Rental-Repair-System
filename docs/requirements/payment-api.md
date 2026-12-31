# AutoRent Payment API and Integration Handoff

Owner: Member 05
Branch: feature/payment-management
Regression-tested implementation: ce9f468

## Base URL

http://localhost:5000/api/payments

Protected requests require a valid Bearer token.
The shared JWT middleware must verify the token and
populate req.user with the authenticated ID and role.

Shared JWT middleware integration is pending.

## API Endpoints

| Method | Endpoint | Allowed roles | Success |
|---|---|---|---|
| POST | /api/payments | Admin, Staff | 201 |
| GET | /api/payments | Admin, Staff | 200 |
| GET | /api/payments/:id | Admin, Staff | 200 |
| PATCH | /api/payments/:id | Admin, Staff | 200 |
| DELETE | /api/payments/:id | Admin | 204 |
| PATCH | /api/payments/:id/confirm | Admin, Staff | 200 |
| PATCH | /api/payments/:id/void | Admin, Staff | 200 |
| GET | /api/payments/balance/:bookingId | Admin, Staff | 200 |
| GET | /api/payments/dashboard | Admin, Staff, Customer | 200 |
| GET | /api/payments/receipt/:bookingId | Admin, Staff, Customer | 200 |

Customers may access only their own eligible bookings
and payment records through dashboard and receipt endpoints.

## Create Payment Draft

Example request body:

    {
      "bookingId": "507f1f77bcf86cd799439012",
      "amount": 500000,
      "paymentType": "Advance",
      "method": "Cash",
      "reference": "PAY-EXAMPLE-001"
    }

The example amount represents LKR 5,000.
The booking ID is illustrative and must be replaced
with an existing approved booking ID.

The server creates the payment with Pending status.

## Update Payment

Only Pending payments can be updated.

Allowed fields:

- amount
- method
- paymentType
- reference

The booking ID, payment date and status cannot be
changed using the update endpoint.

## Confirm Payment

PATCH /api/payments/:id/confirm

No payment date or client-calculated total is required.

The server validates eligibility and available balance,
changes the status to Recorded and assigns paymentDate.

Returned billing fields include totalBillCents and
remainingBalanceCents.

## Void Payment

PATCH /api/payments/:id/void

Example request body:

    {
      "voidReason": "Incorrect payment amount"
    }

Only Recorded payments can be voided.
The trimmed reason must contain 5 to 500 characters.

Voiding preserves payment history.

## Payment Status Rules

- Pending: may be edited, confirmed or deleted by an Admin.
- Recorded: may be voided, but not edited or deleted.
- Voided: retained for payment history.

Admin and Staff can edit and confirm eligible drafts.
Only Admin can delete drafts.

Allowed payment types: Advance, Final.
Allowed methods: Cash, Card, Bank Transfer.

References are unique, trimmed and converted to uppercase.

## Currency Contract

Payment.amount is stored as integer cents.

LKR 10,000 = 1,000,000 cents.

Dashboard and receipt monetary fields are in cents.
Confirmation billing fields ending in Cents are in cents.

The existing booking balance endpoint returns rupee amounts:
rentalCost, lateFee, totalBill, totalPaid and remainingBalance.

The current payment service expects Booking.totalAmount
and Rental.lateFee to be rupee values before conversion.

Members 03, 04 and 05 must confirm this storage agreement
before final integration to avoid double conversion.

## Dashboard Response

The response contains:

- currency: LKR
- unit: cents
- bookings: array of approved booking summaries
- records: array of associated payment records

Booking summaries include id, vehicle, registrationNumber,
customer, status, rentalStatus, rental and late.

Booking summaries also include startDate, endDate,
pickupDate, expectedReturnDate and actualReturnDate.

Available dates are returned as ISO 8601 strings.
Missing dates are returned as null.

Payment records include id, bookingId, amount, paymentType,
method, reference, status and date.

Void reasons are omitted from customer responses.

## Receipt Response

The response contains currency, unit, booking, records
and totals.

The booking object includes the same booking and rental
date fields as the dashboard response.

Totals contain rental, late, billed, paid and outstanding.

Late fees are included only for completed rentals.
Dashboard and receipt responses use Cache-Control: no-store.

Only Recorded payments reduce the outstanding balance.
Voided payments are excluded from the paid total.

## Error Responses

| HTTP status | Meaning |
|---|---|
| 400 | Invalid input or payment eligibility |
| 401 | Authentication required |
| 403 | Access denied |
| 404 | Resource not found or unavailable to the caller |
| 409 | Duplicate reference, overpayment or state conflict |
| 500 | Server or data processing failure |

## Shared Integration Handoff

Member 01:
Connect the shared JWT middleware to payment routes.
Pass authenticated user ID and role to backend controllers.

Member 02:
Register PaymentPage.jsx under the /payments route.
Pass the authenticated token and role through shared auth state.
Connect the Payments navigation item to the shared layout.

Member 03:
Provide approved Booking records with customerId,
vehicleId and totalAmount. Confirm the monetary storage unit.

Member 04:
Provide actual Rental records linked by bookingId.
Final payments require a Completed rental.
Confirm the lateFee monetary storage unit.

Member 05:
Verify authenticated CRUD, balance, receipt and persistence
in the integrated application. Standalone preview files have been removed from the payment branch.

## Remaining Integration Requirements

- Connect shared JWT authentication to payment routes.
- Connect PaymentPage to the shared application layout and routing.
- Confirm booking and rental currency storage units.
- Integrate actual rental completion and late fee calculation.
- Integrate authenticated WebSocket payment notifications.
- Verify customer-specific notification delivery.
- Complete authenticated end-to-end application testing.
- Verify multi-instance concurrency protection.

These requirements remain pending team integration and verification.

## Deployment Consideration

Payment creation, editing and confirmation use an in-process booking lock. Multi-instance deployment requires a shared
concurrency strategy and additional verification.

No real card charges or payment gateway transactions
are processed by this module.

## Testing Evidence

Regression-tested feature commit: ce9f468

Backend tests: 153/153 passed across 14 suites.
Frontend tests: 77/77 passed.

MongoDB integration checks: 16/16 passed.
Browser fixture checks: 15/15 passed.
Total recorded checks: 261/261 passed.

Regression verification date: 2026-12-30.

Browser fixture checks do not represent full authenticated
end-to-end testing of the integrated application.

Historical GitHub Actions evidence:
https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52270027324

https://github.com/OmiraDev/AutoRent-Vehicle-Rental-Repair-System/actions/runs/52270036363

Both workflow runs succeeded.

See docs/testing/payment-integration.md for isolated
MongoDB integration evidence.

Full authenticated browser integration and production
deployment remain pending.
