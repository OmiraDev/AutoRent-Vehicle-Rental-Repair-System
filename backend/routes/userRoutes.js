const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/userController");

// POST /api/auth/register
router.post("/register", registerUser);

// POST /api/auth/login
router.post("/login", loginUser);

// GET /api/auth/me - Protected user profile
const { protect } = require("../middleware/authMiddleware");

router.get("/me", protect, (req, res) => {
    res.status(200).json({
        message: "User profile retrieved successfully",
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            phone: req.user.phone,
            role: req.user.role,
            status: req.user.status
        }
    });
});

module.exports = router;