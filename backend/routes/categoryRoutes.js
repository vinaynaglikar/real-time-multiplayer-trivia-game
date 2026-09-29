const express = require("express");
const { body } = require("express-validator");
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { protect } = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");
const validate = require("../middleware/validate");

const router = express.Router();

router.get("/", getCategories);

router.post(
  "/",
  protect,
  requireAdmin,
  [body("name").trim().notEmpty().withMessage("Category name is required")],
  validate,
  createCategory
);

router.put("/:id", protect, requireAdmin, updateCategory);
router.delete("/:id", protect, requireAdmin, deleteCategory);

module.exports = router;
