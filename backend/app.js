const express = require("express");
const cors = require("cors");
const rentalRoutes = require("./routes/rentalRoutes");

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));
app.use(express.json());
app.use("/api/rentals", rentalRoutes);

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