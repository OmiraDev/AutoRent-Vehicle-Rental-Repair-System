const {
    validateBookingInput
} = require("../validators/bookingValidator");

describe("Booking Input Validator", () => {

    const validBookingData = {
        vehicleId: "507f1f77bcf86cd799439012",
        startDate: "2027-01-10",
        endDate: "2027-01-12"
    };


    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(
            new Date("2026-12-23T06:00:00.000Z")
        );
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    // Valid booking input
    test("should accept valid booking input", () => {
        const result = validateBookingInput(validBookingData);

        expect(result.vehicleId).toBe(validBookingData.vehicleId);
        expect(result.startDate).toEqual(new Date("2027-01-10"));
        expect(result.endDate).toEqual(new Date("2027-01-12"));
    });

    // Invalid vehicle ID
    test("should reject invalid vehicle ID", () => {
        expect(() =>
            validateBookingInput({
                ...validBookingData,
                vehicleId: "invalid-id"
            })
        ).toThrow("Invalid vehicle ID");
    });

    // Invalid date and unauthorized field tests
    test.each([
        [
            "missing start date",
            { startDate: undefined },
            "Date must use YYYY-MM-DD format"
        ],
        [
            "missing end date",
            { endDate: undefined },
            "Date must use YYYY-MM-DD format"
        ],
        [
            "invalid date format",
            { startDate: "10/01/2027" },
            "Date must use YYYY-MM-DD format"
        ],
        [
            "impossible date",
            { startDate: "2027-02-30" },
            "Invalid booking date"
        ],
        [
            "reversed dates",
            { endDate: "2027-01-09" },
            "End date must be after start date"
        ],
        [
            "equal dates",
            { endDate: "2027-01-10" },
            "End date must be after start date"
        ],
        [
            "past booking date",
            { startDate: "2026-12-22" },
            "Booking start date cannot be in the past"
        ],
        [
            "unauthorized price",
            { totalAmount: 1 },
            "Invalid booking fields"
        ],
        [
            "unauthorized status",
            { status: "Approved" },
            "Invalid booking fields"
        ],
        [
            "unauthorized customer ID",
            { customerId: "507f1f77bcf86cd799439011" },
            "Invalid booking fields"
        ]
    ])("should reject %s", (name, changes, error) => {
        expect(() =>
            validateBookingInput({
                ...validBookingData,
                ...changes
            })
        ).toThrow(error);
    });

    // Invalid request body
    test("should reject invalid request body", () => {
        expect(() =>
            validateBookingInput(null)
        ).toThrow("Invalid booking details");
    });

});