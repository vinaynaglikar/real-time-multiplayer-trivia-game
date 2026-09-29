const express = require("express");
const { getDashboard, updateProfile } = require("../controllers/userController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/dashboard", protect, getDashboard);
router.put("/profile", protect, updateProfile);

module.exports = router;
