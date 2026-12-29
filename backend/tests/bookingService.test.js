const {
    calculateBookingDuration,
    calculateBookingCost
} = require("../services/bookingService");

describe("Booking Service", () => {

    // Booking duration tests

    test("should calculate correct booking duration", () => {
        const result = calculateBookingDuration(
            new Date("2027-01-10"),
            new Date("2027-01-12")
        );

        expect(result).toBe(2);
    });

    test.each([
        [
            "reversed dates",
            "2027-01-12",
            "2027-01-10",
            "Invalid booking duration"
        ],
        [
            "equal dates",
            "2027-01-10",
            "2027-01-10",
            "Invalid booking duration"
        ],
        [
            "invalid date",
            "invalid",
            "2027-01-12",
            "Invalid booking dates"
        ]
    ])("should reject %s", (name, start, end, error) => {
        expect(() =>
            calculateBookingDuration(
                new Date(start),
                new Date(end)
            )
        ).toThrow(error);
    });

    // Booking cost tests

    test("should calculate correct booking cost", () => {
        const result = calculateBookingCost(2, 500000);

        expect(result).toBe(1000000);
    });

    test.each([
        [
            "zero booking duration",
            0,
            500000,
            "Invalid booking duration"
        ],
        [
            "negative daily rate",
            2,
            -500000,
            "Invalid daily rate"
        ],
        [
            "fractional cents",
            2,
            5000.50,
            "Invalid daily rate"
        ],
        [
            "booking cost overflow",
            2,
            Number.MAX_SAFE_INTEGER,
            "Invalid booking cost"
        ]
    ])("should reject %s", (name, days, rate, error) => {
        expect(() =>
            calculateBookingCost(days, rate)
        ).toThrow(error);
    });

});