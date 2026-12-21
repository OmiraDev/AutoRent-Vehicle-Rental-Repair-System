const express = require("express");
const cors = require("cors");

const app = express();

const vehicleRoutes = require("./routes/VehicleRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.use("/api/vehicles", vehicleRoutes);
app.use("/api/payments", paymentRoutes);
app.get("/", (req, res) => {
    res.send("AutoRent API is running");
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "OK",
        message: "AutoRent Backend is running"
    });
});

module.exports = app;