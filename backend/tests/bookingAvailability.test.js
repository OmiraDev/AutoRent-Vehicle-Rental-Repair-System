jest.mock("../models/Vehicle", () => ({
    findById: jest.fn()
}));

jest.mock("../models/Booking", () => ({
    exists: jest.fn(),
    distinct: jest.fn()
}));

jest.mock("../models/Maintenance", () => ({
    exists: jest.fn()
}));

jest.mock("../models/Rental", () => ({
    exists: jest.fn()
}));

const Vehicle = require("../models/Vehicle");
const Booking = require("../models/Booking");
const Maintenance = require("../models/Maintenance");
const Rental = require("../models/Rental");

const {
    checkVehicleAvailability
} = require("../services/bookingAvailabilityService");

describe("Booking Availability Service", () => {

    const vehicleId = "507f1f77bcf86cd799439011";
    const bookingId = "507f1f77bcf86cd799439012";

    const startDate = new Date("2027-01-10");
    const endDate = new Date("2027-01-12");

    beforeEach(() => {
        jest.resetAllMocks();

        Vehicle.findById.mockResolvedValue({
            status: "Available"
        });

        Booking.exists.mockResolvedValue(null);
        Booking.distinct.mockResolvedValue([]);
        Maintenance.exists.mockResolvedValue(null);
        Rental.exists.mockResolvedValue(null);
    });

    test("allows available vehicle without conflicts", async () => {
        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );
        expect(result.available).toBe(true);
    });

    test("rejects invalid vehicle ID", async () => {
        await expect(
            checkVehicleAvailability(
                "invalid", startDate, endDate
            )
        ).rejects.toThrow("Invalid vehicle ID");

        expect(Vehicle.findById).not.toHaveBeenCalled();
    });

    test("rejects reversed dates", async () => {
        await expect(
            checkVehicleAvailability(
                vehicleId, endDate, startDate
            )
        ).rejects.toThrow("Invalid booking duration");
    });

    test("rejects equal dates", async () => {
        await expect(
            checkVehicleAvailability(
                vehicleId, startDate, startDate
            )
        ).rejects.toThrow("Invalid booking duration");
    });

    test("rejects missing vehicle", async () => {
        Vehicle.findById.mockResolvedValue(null);

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(result.available).toBe(false);
        expect(result.reason).toBe("Vehicle not found");
    });

    test.each([
        "Unavailable",
        "Rented",
        "Maintenance"
    ])("rejects vehicle status %s", async (status) => {
        Vehicle.findById.mockResolvedValue({ status });

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(result.available).toBe(false);
        expect(result.reason).toBe(
            "Vehicle is not available"
        );

        expect(Booking.exists).not.toHaveBeenCalled();
    });

    test("rejects conflicting booking", async () => {
        Booking.exists.mockResolvedValue({
            _id: bookingId
        });

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(result.available).toBe(false);
        expect(result.reason).toBe(
            "Vehicle has a conflicting booking"
        );
    });

    test("uses correct booking overlap query", async () => {
        await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(Booking.exists).toHaveBeenCalledWith({
            vehicleId,
            status: {
                $in: ["Approved", "Confirmed"]
            },
            startDate: { $lt: endDate },
            endDate: { $gt: startDate }
        });
    });

    test("rejects maintenance conflict", async () => {
        Maintenance.exists.mockResolvedValue({
            _id: "maintenance1"
        });

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(result.available).toBe(false);
        expect(result.reason).toBe(
            "Vehicle has conflicting maintenance"
        );
    });

    test("checks scheduled and ongoing maintenance", async () => {
        await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(Maintenance.exists).toHaveBeenCalledWith({
            vehicleId,
            $or: [
                { status: "In Progress" },
                {
                    status: "Scheduled",
                    startDate: { $lt: endDate },
                    endDate: { $gt: startDate }
                }
            ]
        });
    });

    test("rejects active rental", async () => {
        Booking.distinct.mockResolvedValue([bookingId]);

        Rental.exists.mockResolvedValue({
            _id: "rental1"
        });

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(Rental.exists).toHaveBeenCalledWith({
            bookingId: { $in: [bookingId] },
            status: "Active"
        });

        expect(result.available).toBe(false);
        expect(result.reason).toBe(
            "Vehicle has an active rental"
        );
    });

    test("allows vehicle without active rentals", async () => {
        Booking.distinct.mockResolvedValue([bookingId]);

        const result = await checkVehicleAvailability(
            vehicleId, startDate, endDate
        );

        expect(result.available).toBe(true);
    });

    test("propagates database failures", async () => {
        Vehicle.findById.mockRejectedValue(
            new Error("Database unavailable")
        );

        await expect(
            checkVehicleAvailability(
                vehicleId, startDate, endDate
            )
        ).rejects.toThrow("Database unavailable");
    });
});
