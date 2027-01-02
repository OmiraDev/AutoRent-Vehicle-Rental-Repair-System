# Payment Management Data Model

Owner: Member 05
Module: Payments and Billing
Branch: feature/payment-management

## Database Relationship Diagram

~~~mermaid
erDiagram
    VEHICLE ||--o{ BOOKING : referenced_by
    BOOKING ||--o{ PAYMENT : has
    BOOKING ||--o| RENTAL : has

    VEHICLE {
        ObjectId _id PK
        String registrationNumber UK
        String brand
        String model
        Number dailyRate
    }

    BOOKING {
        ObjectId _id PK
        ObjectId customerId FK
        ObjectId vehicleId FK
        Number totalAmount
        Date startDate
        Date endDate
        String status
    }

    PAYMENT {
        ObjectId _id PK
        ObjectId bookingId FK
        Number amount
        String paymentType
        String method
        String reference UK
        String status
        Date paymentDate
        String voidReason
    }

    RENTAL {
        ObjectId _id PK
        ObjectId bookingId FK,UK
        Date pickupDate
        Date expectedReturnDate
        Date actualReturnDate
        Number lateFee
        String status
    }
~~~
## Conceptual Class Diagram

~~~mermaid
classDiagram
    class PaymentController {
        +createPayment()
        +getPayments()
        +getPaymentById()
        +updatePayment()
        +deletePayment()
        +voidPayment()
        +confirmPayment()
        +getPaymentBalance()
    }

    class PaymentService {
        +getBillInCents()
        +calculateTotalBill()
        +calculateBalance()
        +getTotalPaid()
        +validatePaymentAmount()
        +preparePaymentConfirmation()
        +rupeesToCents()
        +centsToRupees()
    }

    class PaymentDashboardController {
        +getPaymentDashboard()
        +getPaymentReceipt()
        -loadPaymentView()
    }

    class Payment {
        ObjectId bookingId
        Number amount
        String paymentType
        String method
        String reference
        String status
        Date paymentDate
        String voidReason
    }

    class Booking
    class Rental
    class Vehicle

    PaymentController ..> PaymentService
    PaymentController ..> Payment
    PaymentController ..> Booking
    PaymentController ..> Rental

    PaymentDashboardController ..> PaymentService
    PaymentDashboardController ..> Payment
    PaymentDashboardController ..> Booking
    PaymentDashboardController ..> Rental
    PaymentDashboardController ..> Vehicle

    PaymentService ..> Payment
~~~