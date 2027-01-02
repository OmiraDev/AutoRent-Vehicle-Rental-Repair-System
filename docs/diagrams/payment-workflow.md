# Payment Management Workflow

Owner: Member 05
Module: Payments and Billing

## Payment Recording and Confirmation Sequence

~~~mermaid
sequenceDiagram
    autonumber
    actor Staff as Admin or Staff
    participant UI as React Payment Page
    participant API as Payment Controller
    participant DB as MongoDB

    Note over UI,API: Shared JWT integration is pending

    Staff->>UI: Enter payment details
    UI->>UI: Validate input and convert LKR to cents
    UI->>API: POST /api/payments
    API->>API: Verify user role and validate input
    API->>API: Acquire booking lock
    API->>DB: Retrieve booking and completed rental if available
    DB-->>API: Booking and rental details
    API->>DB: Retrieve recorded and pending payments
    API->>API: Validate eligibility and available balance

    alt Invalid details or insufficient balance
        API-->>UI: Return validation error
        UI-->>Staff: Display error message
    else Valid payment draft
        API->>DB: Save Pending payment
        DB-->>API: Saved payment
        API-->>UI: HTTP 201
        UI->>API: Reload payment dashboard
    end

    Note over API: Release acquired booking lock in finally

    Staff->>UI: Confirm pending payment
    UI->>API: PATCH /api/payments/id/confirm
    API->>API: Check role and payment ID
    API->>DB: Retrieve payment
    API->>API: Verify Pending status
    API->>API: Acquire booking lock
    API->>DB: Retrieve current billing information
    API->>API: Revalidate eligibility and balance

    alt Confirmation rejected
        API-->>UI: Return error
        UI-->>Staff: Display error message
    else Confirmation accepted
        API->>DB: Conditionally update Pending payment
        Note over API,DB: Check amount, type and updatedAt
        alt Payment changed or already processed
            DB-->>API: No matching payment
            API-->>UI: HTTP 409 Conflict
            UI-->>Staff: Display conflict message
        else Update successful
            DB-->>API: Recorded payment with paymentDate
            API-->>UI: HTTP 200 and remaining balance
            UI->>API: Reload payment dashboard
            UI-->>Staff: Display updated payment records
        end
    end
    Note over API: Release acquired booking lock in finally
~~~

## Payment State Diagram

~~~mermaid
stateDiagram-v2
    [*] --> Pending: Create payment

    Pending --> Pending: Edit draft
    Pending --> Recorded: Confirm payment
    Pending --> Deleted: Admin deletes draft

    Recorded --> Voided: Void with valid reason

    Deleted --> [*]
    Voided --> [*]
~~~

Deleted represents removal of a pending record rather
than a persisted payment status.

## Receipt Retrieval Sequence

~~~mermaid
sequenceDiagram
    actor User as Authorized User
    participant UI as Payment Page
    participant API as Receipt Controller
    participant DB as MongoDB

    User->>UI: Open bill or receipt
    UI->>API: GET /api/payments/receipt/bookingId
    API->>API: Validate identity and role
    API->>API: Restrict customer access to own bookings
    API->>DB: Retrieve authorized booking
    API->>DB: Retrieve rental and payment history

    alt Booking unavailable or access denied
        API-->>UI: Return error response
    else Authorized booking
        API->>API: Calculate bill and recorded total
        API-->>UI: Receipt data with totals in cents
        UI->>UI: Validate and format receipt
        UI-->>User: Display printable receipt
    end
~~~

## Scope and Limitations

These diagrams describe the implemented payment controller
and React component workflows.

Shared JWT middleware, shared page routing and final
authenticated browser verification are pending.

Production deployment must consider confirmation
concurrency across multiple backend instances.
