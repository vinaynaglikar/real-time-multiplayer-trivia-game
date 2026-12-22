const express = require("express");
const { body } = require("express-validator");
const {
  getOpenQuizzes,
  getAdminQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
} = require("../controllers/quizController");
const { protect } = require("../middleware/auth");
const requireAdmin = require("../middleware/admin");
const validate = require("../middleware/validate");

const router = express.Router();

router.get("/open", protect, getOpenQuizzes);

router.use(protect, requireAdmin);

const quizValidators = [
  body("title").trim().notEmpty().withMessage("Quiz title is required"),
  body("difficulty").optional().isIn(["mixed", "easy", "medium", "hard"]),
  body("questionCount").optional().isInt({ min: 1, max: 50 }),
  body("timeLimit").optional().isInt({ min: 15, max: 30 }),
];

router.get("/", getAdminQuizzes);
router.post("/", quizValidators, validate, createQuiz);
router.put("/:id", updateQuiz);
router.delete("/:id", deleteQuiz);

module.exports = router;
