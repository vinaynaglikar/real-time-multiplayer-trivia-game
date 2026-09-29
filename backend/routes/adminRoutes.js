const express = require("express");
const { getAllUsers, updateUserRole, deleteUser, getStats } = require("../controllers/adminController");
const { protect } = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");

const router = express.Router();

router.use(protect, requireAdmin);

router.get("/stats", getStats);
router.get("/users", getAllUsers);
router.put("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);

module.exports = router;
