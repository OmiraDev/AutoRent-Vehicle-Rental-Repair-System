
jest.mock("../models/Rental", () => ({
    find: jest.fn(),
    create: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
}));

const request = require("supertest");
const app = require("../app");
const Rental = require("../models/Rental");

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

    // Test 2: Create a rental
    test("Should create a new rental", async () => {
        const mockRental = {
            _id: "rental1",
            bookingId: "booking1",
            status: "Draft"
        };

        Rental.create.mockResolvedValue(mockRental);

        const response = await request(app)
            .post("/api/rentals")
            .send({
                bookingId: "booking1",
                pickupDate: "2026-12-24",
                expectedReturnDate: "2026-12-27",
                pickupMileage: 1000
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Draft");
    });

    // Test 3: Get rental by ID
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

    // Test 4: Update a rental
    test("Should update a rental", async () => {
        const mockRental = {
            _id: "rental1",
            status: "Completed"
        };

        Rental.findByIdAndUpdate.mockResolvedValue(mockRental);

        const response = await request(app)
            .put("/api/rentals/rental1")
            .send({
                status: "Completed"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("Completed");
    });

    // Test 5: Delete a rental
    test("Should delete a rental", async () => {
        const mockRental = {
            _id: "rental1"
        };

        Rental.findByIdAndDelete.mockResolvedValue(mockRental);

        const response = await request(app)
            .delete("/api/rentals/rental1");

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    // Test 6: Return 404 when rental is not found
    test("Should return 404 when rental is not found", async () => {
        Rental.findById.mockReturnValue({
            populate: jest.fn().mockResolvedValue(null)
        });

        const response = await request(app)
            .get("/api/rentals/unknown");

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe("Rental not found");
    });

});
