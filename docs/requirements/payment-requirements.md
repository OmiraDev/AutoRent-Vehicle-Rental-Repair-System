# Payment Management Requirements

Member: 05
Branch: feature/payment-management

## 1. Purpose

The Payment Management module manages rental payments,
calculates outstanding balances and maintains payment
records within the AutoRent system.

## 2. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| PAY-FR-01 | Create, view, update and delete eligible payment records. | Must |
| PAY-FR-02 | Support advance and final payments. | Must |
| PAY-FR-03 | Restrict payments to approved bookings and final payments to completed rentals. | Must |
| PAY-FR-04 | Calculate total bills and outstanding balances using booking charges and rental late fees. | Must |
| PAY-FR-05 | Confirm pending payments and void recorded payments. | Must |
| PAY-FR-06 | Restrict payment operations according to user roles. | Must |
| PAY-FR-07 | Allow customers to view their own payment history. | Must |
| PAY-FR-08 | Provide printable bills and receipts. | Must |
| PAY-FR-09 | Support payment search and status filtering. | Should |
| PAY-FR-10 | Provide real-time payment notifications to authorized users. | Must |

## 3. Non-Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| PAY-NFR-01 | Protect payment operations through authentication and role-based authorization. | Must |
| PAY-NFR-02 | Maintain accurate financial calculations using integer cents. | Must |
| PAY-NFR-03 | Store payment records persistently in MongoDB. | Must |
| PAY-NFR-04 | Prevent conflicting payment operations and overpayments. | Must |
| PAY-NFR-05 | Provide a responsive and accessible payment interface. | Should |
| PAY-NFR-06 | Maintain software quality through automated testing and continuous integration. | Must |
| PAY-NFR-07 | Return appropriate error responses without exposing sensitive information. | Must |

## 4. Requirements Prioritization

The MoSCoW method is used to prioritize the payment management requirements based on their importance to the system.

| Priority | Description |
|---|---|
| Must Have | Core payment operations, billing, security, persistence, receipts and real-time notifications. |
| Should Have | Search, status filtering and a responsive, accessible interface. |
| Could Have | Additional payment analytics and advanced reporting. |
| Won't Have | Real payment gateway integration and actual card transactions. |

## 5. Acceptance Criteria

| Requirement | Expected behaviour |
|---|---|
| PAY-FR-01 | Only eligible pending payments can be updated or deleted. |
| PAY-FR-03 | Final payments are rejected before rental completion. |
| PAY-FR-04 | Payments exceeding the available balance are rejected. |
| PAY-FR-02 | Accept valid Advance and Final payment types. |
| PAY-FR-05 | Allow pending payments to be confirmed and recorded payments to be voided. |
| PAY-FR-06 | Allow Admin and Staff to manage payments, with deletion restricted to Admin users. |
| PAY-FR-07 | Allow customers to access only their own payment records. |
| PAY-FR-08 | Display accurate receipt totals and support receipt-only printing. |
| PAY-FR-09 | Display matching payment records based on search terms and selected status. |
| PAY-FR-10 | Deliver real-time payment notifications only to authorized users. |
| PAY-NFR-01 | Accept valid authentication tokens and reject unauthorized requests. |
| PAY-NFR-02 | Calculate monetary values accurately using integer cents. |
| PAY-NFR-03 | Retain payment records in MongoDB after application restarts. |
| PAY-NFR-04 | Prevent conflicting payment operations and reject overpayments. |
| PAY-NFR-05 | Display a responsive interface with accessible controls. |
| PAY-NFR-06 | Pass automated tests and continuous integration checks. |
| PAY-NFR-07 | Return appropriate HTTP error responses without exposing sensitive information. |

### Verification Limitations

Shared JWT authentication, WebSocket notifications,
full accessibility testing, payment persistence after
application restarts and multi-instance concurrency
require further verification in the integrated application.

## 6. Implementation Status

| Feature | Implementation status |
|---|---|
| Payment CRUD operations | Implemented and tested successfully. |
| Bill and balance calculations | Implemented with server-side validation. |
| Customer access restrictions | Verified through backend controller tests. |
| Receipt generation and printing | Verified through browser fixture tests. |
| MongoDB persistence | Verified through database integration tests. |
| JWT authentication | Awaiting integration with the shared authentication module. |
| Frontend navigation | Awaiting integration with the main application. |
| Real-time notifications | Pending shared WebSocket integration. |
| Concurrent payment processing | Verified within a single backend instance. Multi-instance support remains pending. |
| Rental late fee calculation | Awaiting integration with the rental management module. |

The core payment functions have been implemented and tested independently. The remaining work mainly depends on integration with other system modules. Further testing will be required once these modules are connected to the main application.

## 7. Scope Exclusions

The following features are outside the current payment management scope:

- Integration with external payment gateways.
- Processing real credit or debit card transactions.
- Storing sensitive bank account or card details.
- Advanced financial analytics and accounting system integration.

The module records payment information and manages rental billing without processing actual financial transactions.
