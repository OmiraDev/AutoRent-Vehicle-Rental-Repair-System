const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../app");
const Vehicle = require("../models/Vehicle");
const { deleteVehicle } = require("../services/vehicleService");

const sampleVehicle = {
    _id: "65f1a2b3c4d5e6f7a8b9c0d1",
    registrationNumber: "WP-CAA-1234",
    brand: "Toyota",
    model: "Aqua",
    year: 2020,
    type: "Hatchback",
    transmission: "Automatic",
    dailyRate: 8500,
    mileage: 42000,
    imageUrl: "",
    status: "Available"
};

afterEach(() => {
    jest.restoreAllMocks();
});

describe("Vehicle Management API", () => {
    test("POST /api/vehicles should create a vehicle", async () => {
        jest.spyOn(Vehicle.prototype, "save").mockResolvedValue(sampleVehicle);

        const res = await request(app).post("/api/vehicles").send({
            registrationNumber: "WP-CAA-1234",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Hatchback",
            transmission: "Automatic",
            dailyRate: 8500,
            mileage: 42000
        });

        expect(res.statusCode).toBe(201);
        expect(res.body.success).toBe(true);
    });

    test("POST /api/vehicles should return 409 for duplicate registration number", async () => {
        const dupError = new Error("Duplicate key");
        dupError.code = 11000;
        jest.spyOn(Vehicle.prototype, "save").mockRejectedValue(dupError);

        const res = await request(app).post("/api/vehicles").send({
            registrationNumber: "WP-CAA-1234",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Hatchback",
            transmission: "Automatic",
            dailyRate: 8500,
            mileage: 42000
        });

        expect(res.statusCode).toBe(409);
        expect(res.body.success).toBe(false);
    });

    test("POST /api/vehicles should return 400 for invalid data", async () => {
        const res = await request(app).post("/api/vehicles").send({
            registrationNumber: "WP-CAA-1234",
            brand: "Toyota",
            model: "Aqua",
            year: 2020,
            type: "Hatchback",
            transmission: "Automatic",
            dailyRate: -500,
            mileage: 42000
        });

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    test("GET /api/vehicles should support search and filters", async () => {
        const sortMock = jest.fn().mockResolvedValue([sampleVehicle]);
        jest.spyOn(Vehicle, "find").mockReturnValue({ sort: sortMock });

        const res = await request(app).get("/api/vehicles?search=Aqua&transmission=Automatic");

        expect(res.statusCode).toBe(200);
        expect(res.body.count).toBe(1);
        expect(res.body.data[0].brand).toBe("Toyota");
    });

    test("GET /api/vehicles/:id should return 400 for invalid ID", async () => {
        jest.spyOn(mongoose, "isValidObjectId").mockReturnValue(false);

        const res = await request(app).get("/api/vehicles/invalid-id");

        expect(res.statusCode).toBe(400);
        expect(res.body.success).toBe(false);
    });

    test("PUT /api/vehicles/:id and DELETE /api/vehicles/:id should work", async () => {
        jest.spyOn(mongoose, "isValidObjectId").mockReturnValue(true);
        jest.spyOn(Vehicle, "findByIdAndUpdate").mockResolvedValue({
            ...sampleVehicle,
            dailyRate: 9200,
            status: "Maintenance"
        });
        jest.spyOn(Vehicle, "findByIdAndDelete").mockResolvedValue(sampleVehicle);

        const updated = await request(app)
            .put(`/api/vehicles/${sampleVehicle._id}`)
            .send({
                registrationNumber: "WP-CAA-1234",
                brand: "Toyota",
                model: "Aqua",
                year: 2020,
                type: "Hatchback",
                transmission: "Automatic",
                dailyRate: 9200,
                mileage: 42000,
                status: "Maintenance"
            });

        expect(updated.statusCode).toBe(200);
        expect(updated.body.data.dailyRate).toBe(9200);

        const deleted = await request(app).delete(`/api/vehicles/${sampleVehicle._id}`);
        expect(deleted.statusCode).toBe(200);
        expect(deleted.body.success).toBe(true);
    });

    test("deleteVehicle should return 409 when referenceChecks find linked records", async () => {
        const deleteSpy = jest.spyOn(Vehicle, "findByIdAndDelete");

        await expect(
            deleteVehicle(sampleVehicle._id, {
                referenceChecks: [async () => 0, async () => 2]
            })
        ).rejects.toMatchObject({
            status: 409,
            message: "Cannot delete vehicle with linked records"
        });

        expect(deleteSpy).not.toHaveBeenCalled();
    });
});
