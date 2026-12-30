# Payment Module Design Principles

Owner: Member 05
Module: Payments and Billing
Branch: feature/payment-management

## 1. MVC Architecture

| Layer | Implementation | Responsibility |
|---|---|---|
| Model | Payment, Booking, Rental and Vehicle models | Database schemas, validation and persistence. |
| View | PaymentPage.jsx and Payments.jsx | Payment forms, records, balances and receipts. |
| Controller | paymentController.js and paymentDashboardController.js | Request handling, authorization checks and payment operations. |
| Service | paymentService.js | Reusable billing and balance calculations. |

## 2. SOLID Principles

| Principle | Implementation Evidence |
|---|---|
| Single Responsibility (SRP) | Billing calculations, API requests and UI responsibilities are separated into different modules. |
| Open/Closed (OCP) | Modular functions support extension, although adding payment operations may require existing code changes. |
| Liskov Substitution (LSP) | No explicit inheritance-based implementation is present. |
| Interface Segregation (ISP) | Separate exported functions provide focused payment operations. |
| Dependency Inversion (DIP) | PaymentPage accepts loadPaymentData as an injectable dependency, although full dependency inversion is not implemented. |

## 3. DRY Principle

| Reusable Function | Purpose |
|---|---|
| paymentRequest() | Centralizes HTTP requests and API error handling. |
| checkStaff() | Reuses staff authorization checks across payment operations. |
| checkEligibility() | Centralizes booking and rental eligibility validation. |
| checkDraftBalance() | Reuses available balance validation during creation and updates. |
| getBillInCents() | Centralizes backend billing and currency conversion. |
| isValidPaymentRecord() | Reuses payment record validation for dashboards and receipts. |
| loadPaymentView() | Shares data retrieval logic between dashboard and receipt endpoints. |
| releaseBookingLock() | Centralizes booking lock cleanup. |

## 4. Design Limitations
- Shared JWT authentication and application routing require team integration.
- The current booking lock protects concurrent operations within a single backend process only.
- Frontend validation improves usability, while backend validation remains authoritative.
- Real-time payment notifications require shared WebSocket integration.
- Full compliance with all SOLID principles has not been established.
