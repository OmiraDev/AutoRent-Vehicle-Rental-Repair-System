const request = require("supertest");
const app = require("../app");

describe("Payment API Security Tests", () => {

    test("Reject unauthorized payment creation", async () => {
        const response = await request(app)
            .post("/api/payments")
            .send({
                amount: 500000,
                method: "Cash"
            });

        expect(response.statusCode).toBe(401);
    });

    test("Reject unauthorized payment listing", async () => {
        const response = await request(app)
            .get("/api/payments");

        expect(response.statusCode).toBe(401);
    });

    test("Reject unauthorized payment details", async () => {
        const response = await request(app)
            .get("/api/payments/507f1f77bcf86cd799439011");

        expect(response.statusCode).toBe(401);
    });

    test("Reject unauthorized payment update", async () => {
        const response = await request(app)
            .patch("/api/payments/507f1f77bcf86cd799439011")
            .send({
                amount: 600000
            });

        expect(response.statusCode).toBe(401);
    });

    test("Reject unauthorized payment deletion", async () => {
        const response = await request(app)
            .delete("/api/payments/507f1f77bcf86cd799439011");

        expect(response.statusCode).toBe(401);
    });

});

test.each([
    ["get", "/dashboard"],
    ["get", "/receipt/507f1f77bcf86cd799439011"],
    ["patch", "/507f1f77bcf86cd799439011/void"],
    ["patch", "/507f1f77bcf86cd799439011/confirm"],
    ["get", "/balance/507f1f77bcf86cd799439011"]
])("Reject unauthorized %s %s", async (method, path) => {
    const response = await request(app)[method](
        `/api/payments${path}`
    );

    expect(response.statusCode).toBe(401);
});
