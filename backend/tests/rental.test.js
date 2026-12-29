
jest.mock("../models/Rental", () => ({
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
}));

jest.mock("../models/Booking", () => ({
    findById: jest.fn()
}));

jest.mock("../models/Vehicle", () => ({
    findById: jest.fn()
}));

const request = require("supertest");
const app = require("../app");

const Rental = require("../models/Rental");
const Booking = require("../models/Booking");
const Vehicle = require("../models/Vehicle");

describe("Rental API Tests", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Test 1: Get all rentals
    test("Should return all rentals", async () => {
        const mockRentals = [
            { _id: "rental1", status: "Active" },
            { _id: "rental2", status: "Completed" }
        ];

        Rental.find.mockReturnValue({
            populate: jest.fn().mockResolvedValue(mockRentals)
        });

        const response = await request(app)
            .get("/api/rentals");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.count).toBe(2);
    });

    // Test 2: Create a rental successfully
    test("Should create a new rental", async () => {
        const mockBooking = {
            _id: "booking1",
            status: "Approved",
            vehicleId: "vehicle1",
            startDate: new Date("2026-12-24"),
            endDate: new Date("2026-12-27")
        };

        const mockVehicle = {
            _id: "vehicle1",
            status: "Available"
        };

        const mockRental = {
            _id: "rental1",
            bookingId: "booking1",
            status: "Draft"
        };

        Booking.findById.mockResolvedValue(mockBooking);
        Rental.findOne.mockResolvedValue(null);
        Vehicle.findById.mockResolvedValue(mockVehicle);
        Rental.create.mockResolvedValue(mockRental);

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Draft");
        expect(Booking.findById).toHaveBeenCalledWith("booking1");
        expect(Vehicle.findById).toHaveBeenCalledWith("vehicle1");
    });

    // Test 3: Return 404 when booking is not found
    test("Should return 404 when booking is not found", async () => {
        Booking.findById.mockResolvedValue(null);

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "unknown",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Booking not found");
    });

    // Test 4: Reject rental for non-approved booking
    test("Should reject rental when booking is not approved", async () => {
        Booking.findById.mockResolvedValue({
            _id: "booking1",
            status: "Pending"
        });

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Only approved bookings can be converted into rentals"
        );
    });

    // Test 5: Reject duplicate rental
    test("Should reject when rental already exists for booking", async () => {
        Booking.findById.mockResolvedValue({
            _id: "booking1",
            status: "Approved"
        });

        Rental.findOne.mockResolvedValue({
            _id: "existingRental"
        });

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "A rental already exists for this booking"
        );
    });

    // Test 6: Return 404 when vehicle is not found
    test("Should return 404 when vehicle is not found", async () => {
        Booking.findById.mockResolvedValue({
            _id: "booking1",
            status: "Approved",
            vehicleId: "vehicle1"
        });

        Rental.findOne.mockResolvedValue(null);
        Vehicle.findById.mockResolvedValue(null);

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Vehicle not found");
    });

    // Test 7: Reject rental when vehicle is unavailable
    test("Should reject rental when vehicle is not available", async () => {
        Booking.findById.mockResolvedValue({
            _id: "booking1",
            status: "Approved",
            vehicleId: "vehicle1"
        });

        Rental.findOne.mockResolvedValue(null);

        Vehicle.findById.mockResolvedValue({
            _id: "vehicle1",
            status: "Maintenance"
        });

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Vehicle is not available");
    });

    // Test 8: Get rental by ID
    test("Should return a rental by ID", async () => {
        const mockRental = {
            _id: "rental1",
            status: "Active"
        };

        Rental.findById.mockReturnValue({
            populate: jest.fn().mockResolvedValue(mockRental)
        });

        const response = await request(app)
            .get("/api/rentals/rental1");

        expect(response.statusCode).toBe(200);
        expect(response.body.data._id).toBe("rental1");
    });

    // Test 9: Update pickup mileage of a draft rental
    test("Should update pickup mileage of a draft rental", async () => {
        const mockRental = {
            _id: "rental1",
            status: "Draft",
            pickupMileage: 1000,
            save: jest.fn().mockResolvedValue(true)
        };

        Rental.findById.mockResolvedValue(mockRental);

        const response = await request(app)
            .patch("/api/rentals/rental1")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.pickupMileage).toBe(1200);
        expect(mockRental.pickupMileage).toBe(1200);
        expect(mockRental.save).toHaveBeenCalled();
    });
    // Test 10: Prevent direct status modification
    test("Should reject attempts to change rental status directly", async () => {
        const mockRental = {
            _id: "rental1",
            status: "Draft",
            pickupMileage: 1000,
            save: jest.fn().mockResolvedValue(true)
        };

        Rental.findById.mockResolvedValue(mockRental);

        const response = await request(app)
            .patch("/api/rentals/rental1")
            .send({
                status: "Completed"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Only pickup mileage can be updated for draft rentals"
        );

        expect(mockRental.status).toBe("Draft");
        expect(mockRental.save).not.toHaveBeenCalled();
    });

    // Test 11: Prevent updating an active rental
    test("Should reject updates to an active rental", async () => {
        const mockRental = {
            _id: "rental1",
            status: "Active",
            pickupMileage: 1000,
            save: jest.fn().mockResolvedValue(true)
        };

        Rental.findById.mockResolvedValue(mockRental);

        const response = await request(app)
            .patch("/api/rentals/rental1")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Only draft rentals can be updated"
        );

        expect(mockRental.save).not.toHaveBeenCalled();
    });
    // Test 12: Delete a draft rental
    test("Should delete a draft rental", async () => {
    const mockRental = {
        _id: "rental1",
        status: "Draft"
    };

    Rental.findById.mockResolvedValue(mockRental);
    Rental.findByIdAndDelete.mockResolvedValue(mockRental);

    const response = await request(app)
        .delete("/api/rentals/rental1");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Rental.findById).toHaveBeenCalledWith("rental1");
    expect(Rental.findByIdAndDelete).toHaveBeenCalledWith("rental1");
});
    // Test 11: Prevent deleting an active rental
    test("Should not delete an active rental", async () => {
    Rental.findById.mockResolvedValue({
        _id: "rental1",
        status: "Active"
    });

    const response = await request(app)
        .delete("/api/rentals/rental1");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
        "Only draft rentals can be deleted"
    );
    expect(Rental.findByIdAndDelete).not.toHaveBeenCalled();
});

    // Test 12: Prevent deleting a completed rental
    test("Should not delete a completed rental", async () => {
    Rental.findById.mockResolvedValue({
        _id: "rental1",
        status: "Completed"
    });

    const response = await request(app)
        .delete("/api/rentals/rental1");

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
        "Only draft rentals can be deleted"
    );
    expect(Rental.findByIdAndDelete).not.toHaveBeenCalled();
});
    // Test 11: Return 404 when rental is not found
    test("Should return 404 when rental is not found", async () => {
        Rental.findById.mockReturnValue({
            populate: jest.fn().mockResolvedValue(null)
        });

        const response = await request(app)
            .get("/api/rentals/unknown");

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Rental not found");
    });

    // Test 16: Successfully pickup a vehicle
    test("Should pickup a vehicle successfully", async () => {
        const mockRental = {
            _id: "rental1",
            bookingId: "booking1",
            status: "Draft",
            pickupMileage: 1000,
            save: jest.fn().mockResolvedValue(true)
        };

        const mockBooking = {
            _id: "booking1",
            vehicleId: "vehicle1"
        };

        const mockVehicle = {
            _id: "vehicle1",
            status: "Available",
            save: jest.fn().mockResolvedValue(true)
        };

        Rental.findById.mockResolvedValue(mockRental);
        Booking.findById.mockResolvedValue(mockBooking);
        Vehicle.findById.mockResolvedValue(mockVehicle);

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(mockRental.status).toBe("Active");
        expect(mockRental.pickupMileage).toBe(1200);
        expect(mockRental.save).toHaveBeenCalled();
        expect(mockVehicle.status).toBe("Unavailable");
        expect(mockVehicle.save).toHaveBeenCalled();
    });

    // Test 17: Reject pickup when mileage is null
    test("Should reject pickup when mileage is null", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Draft"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: null
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Valid pickup mileage is required"
        );
    });

    // Test 18: Reject pickup when mileage is empty
    test("Should reject pickup when mileage is empty", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Draft"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: ""
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Valid pickup mileage is required"
        );
    });

    // Test 19: Reject pickup when mileage is not numeric
    test("Should reject pickup when mileage is not numeric", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Draft"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: "abc"
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Valid pickup mileage is required"
        );
    });

    // Test 20: Reject pickup when mileage is negative
    test("Should reject pickup when mileage is negative", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Draft"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: -100
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Valid pickup mileage is required"
        );
    });

    // Test 21: Return 404 when rental is not found during pickup
    test("Should return 404 when pickup rental is not found", async () => {
        Rental.findById.mockResolvedValue(null);

        const response = await request(app)
            .patch("/api/rentals/unknown/pickup")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Rental not found");
    });

    // Test 22: Reject pickup for non-draft rental
    test("Should reject pickup when rental is not in Draft status", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Active"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Only draft rentals can be picked up"
        );
    });

    // Test 23: Reject pickup without valid mileage
    test("Should reject pickup when mileage is invalid", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            status: "Draft"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: -100
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Valid pickup mileage is required"
        );
    });

    // Test 24: Return 404 when booking is not found during pickup
    test("Should return 404 when booking is not found during pickup", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            bookingId: "booking1",
            status: "Draft"
        });

        Booking.findById.mockResolvedValue(null);

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Booking not found");
    });

    // Test 25: Reject pickup when vehicle is unavailable
    test("Should reject pickup when vehicle is unavailable", async () => {
        Rental.findById.mockResolvedValue({
            _id: "rental1",
            bookingId: "booking1",
            status: "Draft"
        });

        Booking.findById.mockResolvedValue({
            _id: "booking1",
            vehicleId: "vehicle1"
        });

        Vehicle.findById.mockResolvedValue({
            _id: "vehicle1",
            status: "Maintenance"
        });

        const response = await request(app)
            .patch("/api/rentals/rental1/pickup")
            .send({
                pickupMileage: 1200
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe("Vehicle is not available");
    });

});
