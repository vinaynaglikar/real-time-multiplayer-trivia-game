const express = require("express");
const { body } = require("express-validator");
const {
  getQuestions,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} = require("../controllers/questionController");
const { protect } = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");
const validate = require("../middleware/validate");

const router = express.Router();

// Every route here is admin-only. Players never fetch questions (with
// correct answers attached) over REST - they receive sanitized question
// data exclusively through Socket.IO during an active game.
router.use(protect, requireAdmin);

const questionValidators = [
  body("category").notEmpty().withMessage("Category is required"),
  body("text").trim().notEmpty().withMessage("Question text is required"),
  body("options").isArray({ min: 2, max: 6 }).withMessage("Provide 2-6 options"),
  body("correctAnswerIndex").isInt({ min: 0 }).withMessage("correctAnswerIndex must be a non-negative integer"),
  body("difficulty").optional().isIn(["easy", "medium", "hard"]),
];

router.get("/", getQuestions);
router.get("/:id", getQuestionById);
router.post("/", questionValidators, validate, createQuestion);
router.put("/:id", updateQuestion);
router.delete("/:id", deleteQuestion);

module.exports = router;
