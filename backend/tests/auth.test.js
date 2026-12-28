jest.mock("../models/User", () => ({
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn()
}));

jest.mock("bcryptjs", () => ({
    hash: jest.fn(),
    compare: jest.fn()
}));

const request = require("supertest");
const app = require("../app");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "test-secret-key-for-authentication";

describe("User Login API", () => {

    beforeEach(() => {
        jest.clearAllMocks();
    });

    test("Should reject login when fields are missing", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({});

        expect(response.statusCode).toBe(400);
    });

    test("Should reject an unknown email", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "unknown@example.com",
                password: "password123"
            });

        expect(response.statusCode).toBe(401);
    });

    test("Should reject an incorrect password", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                _id: "user123",
                status: "Active",
                passwordHash: "hashedPassword"
            })
        });

        bcrypt.compare.mockResolvedValue(false);

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "wrongpassword"
            });

        expect(response.statusCode).toBe(401);
    });

    test("Should login successfully with correct credentials", async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue({
                _id: "user123",
                name: "Test User",
                email: "test@example.com",
                phone: "0771234567",
                role: "Customer",
                status: "Active",
                passwordHash: "hashedPassword"
            })
        });

        bcrypt.compare.mockResolvedValue(true);

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "password123"
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.message).toBe("Login successful");
        expect(response.body.token).toBeDefined();

        const decoded = jwt.verify(
            response.body.token,
            process.env.JWT_SECRET
        );

        expect(decoded.userId).toBe("user123");
        expect(response.body.user.email).toBe("test@example.com");
    });

});