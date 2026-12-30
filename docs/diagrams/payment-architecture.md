# Payment Management Component Architecture

Owner: Member 05
Branch: feature/payment-management

## Component Diagram

~~~mermaid
flowchart TD
    subgraph Frontend["React Frontend"]
        PAGE["PaymentPage.jsx"]
        UI["Payments.jsx"]
        BILL["billing.js"]
        CSS["payments.css"]
        ACTION["paymentActions.js"]
        API["Frontend paymentService.js"]

        PAGE --> UI
        PAGE --> ACTION
        PAGE --> API
        UI --> BILL
        UI --> CSS
        ACTION --> API
    end

    subgraph Backend["Node.js / Express Backend"]
        APP["app.js"]
        ROUTES["paymentRoutes.js"]
        CTRL["paymentController.js"]
        DASH["paymentDashboardController.js"]
        SERVICE["Backend paymentService.js"]

        APP --> ROUTES
        ROUTES --> CTRL
        ROUTES --> DASH
        CTRL --> SERVICE
        DASH --> SERVICE
    end

    subgraph Models["Mongoose Models"]
        P["Payment.js"]
        B["Booking.js"]
        R["Rental.js"]
        V["Vehicle.js"]
    end

    API -->|REST API / JSON| APP
    CTRL --> P
    CTRL --> B
    CTRL --> R
    DASH --> P
    DASH --> B
    DASH --> R
    DASH --> V

    P --> DB[("MongoDB")]
    B --> DB
    R --> DB
    V --> DB
~~~

## Component Responsibilities

| Component | Responsibility |
|---|---|
| PaymentPage.jsx | Loads payment data and coordinates payment operations. |
| Payments.jsx | Displays payment records, forms and printable receipts. |
| billing.js | Validates payment inputs and performs frontend billing calculations. |
| payments.css | Defines interface styling, responsive layouts and receipt printing styles. |
| paymentActions.js | Directs payment operations to the appropriate API functions. |
| Frontend paymentService.js | Sends HTTP requests and handles API responses. |
| app.js | Configures the Express application and registers API routes. |
| paymentRoutes.js | Defines payment management API endpoints. |
| paymentController.js | Handles CRUD operations, confirmation, voiding and authorization checks. |
| paymentDashboardController.js | Retrieves dashboard data and generates receipt information. |
| Backend paymentService.js | Performs server-side billing and balance calculations. |
| Mongoose Models | Define database schemas and manage database access. |
| MongoDB | Provides persistent storage for application records. |
## Architecture Limitations

- Shared JWT authentication middleware is awaiting integration.
- The payment page is not yet connected to the main application routing.
- Real-time payment notifications require shared WebSocket integration.
- Payment concurrency protection currently operates within a single backend instance.
- Full authenticated end-to-end testing remains pending.

The diagram represents the existing payment module
components and their dependencies rather than a fully
integrated production system.