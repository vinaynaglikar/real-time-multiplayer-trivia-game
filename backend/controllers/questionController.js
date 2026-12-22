const Question = require("../models/Question");

// @desc    List questions (admin view - includes correct answers)
// @route   GET /api/questions
// @access  Admin
const getQuestions = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;
    if (req.query.search) {
      const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (escaped) filter.text = { $regex: escaped, $options: "i" };
    }

    const questions = await Question.find(filter).populate("category", "name slug").sort({ createdAt: -1 });
    res.json(questions);
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single question
// @route   GET /api/questions/:id
// @access  Admin
const getQuestionById = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id).populate("category", "name slug");
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json(question);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a question
// @route   POST /api/questions
// @access  Admin
const createQuestion = async (req, res, next) => {
  try {
    const { category, text, options, correctAnswerIndex, difficulty } = req.body;

    if (correctAnswerIndex < 0 || correctAnswerIndex >= options.length) {
      return res.status(400).json({ message: "correctAnswerIndex must point at one of the options" });
    }

    const question = await Question.create({
      category,
      text,
      options,
      correctAnswerIndex,
      difficulty,
      createdBy: req.user._id,
    });
    res.status(201).json(question);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a question
// @route   PUT /api/questions/:id
// @access  Admin
const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: "Question not found" });

    const fields = ["category", "text", "options", "correctAnswerIndex", "difficulty"];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) question[field] = req.body[field];
    });

    if (question.correctAnswerIndex >= question.options.length) {
      return res.status(400).json({ message: "correctAnswerIndex must point at one of the options" });
    }

    await question.save();
    res.json(question);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a question
// @route   DELETE /api/questions/:id
// @access  Admin
const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ message: "Question not found" });
    res.json({ message: "Question deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getQuestions, getQuestionById, createQuestion, updateQuestion, deleteQuestion };
