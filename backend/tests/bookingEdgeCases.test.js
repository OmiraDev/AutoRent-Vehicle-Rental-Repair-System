jest.mock("../services/bookingDatabaseLockService", () => ({
    withDatabaseBookingLock: jest.fn()
}));

const {
    withDatabaseBookingLock
} = require("../services/bookingDatabaseLockService");

jest.mock("../models/Booking", () => ({
    create: jest.fn(),
    findOne: jest.fn(),
    findOneAndUpdate: jest.fn()
}));

jest.mock("../models/Vehicle", () => ({
    findById: jest.fn()
}));

jest.mock("../models/Rental", () => ({
    exists: jest.fn()
}));

jest.mock("../models/Payment", () => ({
    exists: jest.fn()
}));

jest.mock("../services/bookingAvailabilityService", () => ({
    checkVehicleAvailability: jest.fn()
}));

const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");
const Rental = require("../models/Rental");
const Payment = require("../models/Payment");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

const {
    createBooking,
    updateBookingDates
} = require("../controllers/bookingController");

const {
    updateBookingStatus
} = require("../controllers/bookingStatusController");

const customerId = "507f1f77bcf86cd799439011";
const vehicleId = "507f1f77bcf86cd799439012";
const bookingId = "507f1f77bcf86cd799439013";
const staffId = "507f1f77bcf86cd799439014";

function futureDate(days) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

const startDate = futureDate(30);
const endDate = futureDate(32);

function response() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}

function bookingRecord() {
    return {
        _id: bookingId,
        customerId,
        vehicleId,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        totalAmount: 10000,
        status: "Pending",
        updatedAt: new Date(),
        validate: jest.fn().mockResolvedValue(undefined)
    };
}

function customerRequest() {
    return {
        user: {
            _id: customerId,
            role: "Customer"
        },
        params: { id: bookingId },
        body: {
            vehicleId,
            startDate,
            endDate
        }
    };
}

function staffRequest() {
    return {
        user: {
            _id: staffId,
            role: "Staff"
        },
        params: { id: bookingId },
        body: { status: "Approved" }
    };
}

describe("Booking Defensive Edge Cases", () => {
    beforeEach(() => {
        jest.resetAllMocks();
        withDatabaseBookingLock.mockImplementation((id, operation) => operation());

        Vehicle.findById.mockResolvedValue({
            _id: vehicleId,
            status: "Available",
            dailyRate: 5000
        });

        Booking.findOne.mockResolvedValue(bookingRecord());

        Rental.exists.mockResolvedValue(null);
        Payment.exists.mockResolvedValue(null);

        checkVehicleAvailability.mockResolvedValue({
            available: true,
            reason: "Vehicle is available"
        });

        jest.spyOn(console, "error")
            .mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("rejects unsafe integer prices", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 90071992547410
        });

        const res = response();

        await createBooking(customerRequest(), res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(console.error).toHaveBeenCalledWith(
            "Booking creation failed:",
            "Invalid booking price"
        );

        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects creation when price precision is lost", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 45035996273704.91
        });

        const res = response();

        await createBooking(customerRequest(), res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(console.error).toHaveBeenCalledWith(
            "Booking creation failed:",
            "Booking price exceeds safe precision"
        );

        expect(Booking.create).not.toHaveBeenCalled();
    });

    test("rejects date update when price precision is lost", async () => {
        Vehicle.findById.mockResolvedValue({
            status: "Available",
            dailyRate: 45035996273704.91
        });

        const req = customerRequest();
        req.body = { startDate, endDate };

        const res = response();

        await updateBookingDates(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(console.error).toHaveBeenCalledWith(
            "Booking update failed:",
            "Booking price exceeds safe precision"
        );

        expect(Booking.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });

    test("rejects approval when booking disappears before reload", async () => {
        Booking.findOne
            .mockResolvedValueOnce(bookingRecord())
            .mockResolvedValueOnce(null);

        const res = response();

        await updateBookingStatus(staffRequest(), res);

        expect(res.status).toHaveBeenCalledWith(404);

        expect(Booking.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });

    test("rejects approval when vehicle relationship changes", async () => {
        Booking.findOne
            .mockResolvedValueOnce(bookingRecord())
            .mockResolvedValueOnce({
                ...bookingRecord(),
                vehicleId: "507f1f77bcf86cd799439099"
            });

        const res = response();

        await updateBookingStatus(staffRequest(), res);

        expect(res.status).toHaveBeenCalledWith(409);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Booking changed. Please try again"
        });

        expect(Booking.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });

    test("rejects approval of invalid stored timestamps", async () => {
        const invalidBooking = bookingRecord();
        invalidBooking.startDate.setUTCHours(12);

        Booking.findOne.mockResolvedValue(invalidBooking);

        const res = response();

        await updateBookingStatus(staffRequest(), res);

        expect(res.status).toHaveBeenCalledWith(409);

        expect(res.json).toHaveBeenCalledWith({
            success: false,
            message: "Booking dates are no longer valid"
        });

        expect(Booking.findOneAndUpdate)
            .not.toHaveBeenCalled();
    });
});
