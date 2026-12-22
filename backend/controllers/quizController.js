const mongoose = require("mongoose");
const Quiz = require("../models/Quiz");
const Question = require("../models/Question");
const generateRoomCode = require("../utils/roomCode");
const { getActiveRoomSummary } = require("../sockets/gameSocket");

const DIFFICULTY_POINTS = Question.DIFFICULTY_POINTS || { easy: 10, medium: 20, hard: 30 };

async function generateUniqueQuizCode() {
  let code = generateRoomCode();
  while ((await Quiz.exists({ roomCode: code })) || getActiveRoomSummary(code)) {
    code = generateRoomCode();
  }
  return code;
}

function buildQuestionFilter(topics = [], difficulty = "mixed") {
  const filter = {};
  if (Array.isArray(topics) && topics.length > 0) {
    filter.category = { $in: topics.map((id) => new mongoose.Types.ObjectId(id)) };
  }
  if (difficulty && difficulty !== "mixed") {
    filter.difficulty = difficulty;
  }
  return filter;
}

function normalizeCustomQuestions(rawList) {
  if (!Array.isArray(rawList)) return { error: null, items: [] };
  const items = [];
  for (let i = 0; i < rawList.length; i++) {
    const q = rawList[i];
    const text = String(q?.text || "").trim();
    const options = Array.isArray(q?.options)
      ? q.options.map((o) => String(o || "").trim()).filter(Boolean)
      : [];
    const correctAnswerIndex = Number(q?.correctAnswerIndex ?? 0);
    const difficulty = ["easy", "medium", "hard"].includes(q?.difficulty) ? q.difficulty : "medium";

    if (!text) return { error: `Question ${i + 1} is missing prompt text`, items: [] };
    if (options.length < 2 || options.length > 6) {
      return { error: `Question ${i + 1} needs between 2 and 6 options`, items: [] };
    }
    if (correctAnswerIndex < 0 || correctAnswerIndex >= options.length) {
      return { error: `Question ${i + 1} has an invalid correct answer selection`, items: [] };
    }

    items.push({
      text,
      options,
      correctAnswerIndex,
      difficulty,
      points: DIFFICULTY_POINTS[difficulty] || 20,
    });
  }
  return { error: null, items };
}

// @desc    List open/live public quizzes for players to join
// @route   GET /api/quizzes/open
// @access  Private
const getOpenQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ status: { $in: ["open", "live"] }, isPublic: true })
      .select("-customQuestions.correctAnswerIndex")
      .populate("topics", "name slug")
      .populate("createdBy", "username")
      .sort({ createdAt: -1 })
      .lean();

    const enriched = quizzes.map((q) => {
      const liveRoom = q.roomCode ? getActiveRoomSummary(q.roomCode) : null;
      return {
        ...q,
        livePlayerCount: liveRoom ? liveRoom.players.length : 0,
      };
    });

    res.json(enriched);
  } catch (error) {
    next(error);
  }
};

// @desc    List all arranged quizzes (admin view)
// @route   GET /api/quizzes
// @access  Admin
const getAdminQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find()
      .populate("topics", "name slug")
      .populate("createdBy", "username")
      .sort({ createdAt: -1 })
      .lean();

    const enriched = quizzes.map((q) => {
      const liveRoom = q.roomCode ? getActiveRoomSummary(q.roomCode) : null;
      return {
        ...q,
        livePlayerCount: liveRoom ? liveRoom.players.length : 0,
      };
    });

    res.json(enriched);
  } catch (error) {
    next(error);
  }
};

// @desc    Create & arrange a topic-based quiz
// @route   POST /api/quizzes
// @access  Admin
const createQuiz = async (req, res, next) => {
  try {
    const {
      title,
      description = "",
      topics = [],
      difficulty = "mixed",
      questionCount = 10,
      timeLimit = 20,
      selectedQuestions = [],
      customQuestions = [],
      status = "open",
      isPublic = true,
    } = req.body;

    const cleanTopics = Array.isArray(topics) ? topics.filter(Boolean) : [];
    const cleanSelected = Array.isArray(selectedQuestions) ? selectedQuestions.filter(Boolean) : [];
    const { error: customErr, items: cleanCustom } = normalizeCustomQuestions(customQuestions);
    if (customErr) return res.status(400).json({ message: customErr });

    if (cleanCustom.length === 0 && cleanSelected.length === 0) {
      const available = await Question.countDocuments(buildQuestionFilter(cleanTopics, difficulty));
      if (available === 0) {
        return res.status(400).json({
          message: "Add at least one custom question, or pick a topic that already has questions.",
        });
      }
    }

    const parsedCount = Math.min(Math.max(parseInt(questionCount, 10) || 10, 1), 50);
    const parsedTime = Math.min(Math.max(parseInt(timeLimit, 10) || 20, 15), 30);
    const roomCode = status === "draft" ? undefined : await generateUniqueQuizCode();

    const resolvedCount =
      cleanCustom.length > 0
        ? cleanCustom.length
        : cleanSelected.length > 0
          ? cleanSelected.length
          : parsedCount;

    const quiz = await Quiz.create({
      title,
      description,
      topics: cleanTopics,
      difficulty,
      questionCount: resolvedCount,
      timeLimit: parsedTime,
      selectedQuestions: cleanCustom.length > 0 ? [] : cleanSelected,
      customQuestions: cleanCustom,
      roomCode,
      status: ["draft", "open"].includes(status) ? status : "open",
      isPublic: Boolean(isPublic),
      createdBy: req.user._id,
    });

    const populated = await Quiz.findById(quiz._id)
      .populate("topics", "name slug")
      .populate("createdBy", "username");

    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

// @desc    Update or change status of an arranged quiz
// @route   PUT /api/quizzes/:id
// @access  Admin
const updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });

    const {
      title,
      description,
      topics,
      difficulty,
      questionCount,
      timeLimit,
      selectedQuestions,
      customQuestions,
      status,
      isPublic,
    } = req.body;

    if (title !== undefined) quiz.title = title;
    if (description !== undefined) quiz.description = description;
    if (topics !== undefined) quiz.topics = Array.isArray(topics) ? topics.filter(Boolean) : [];
    if (difficulty !== undefined) quiz.difficulty = difficulty;
    if (timeLimit !== undefined) {
      quiz.timeLimit = Math.min(Math.max(parseInt(timeLimit, 10) || 20, 15), 30);
    }

    if (customQuestions !== undefined) {
      const { error: customErr, items: cleanCustom } = normalizeCustomQuestions(customQuestions);
      if (customErr) return res.status(400).json({ message: customErr });
      quiz.customQuestions = cleanCustom;
      if (cleanCustom.length > 0) {
        quiz.selectedQuestions = [];
        quiz.questionCount = cleanCustom.length;
      }
    }

    if (selectedQuestions !== undefined && (!quiz.customQuestions || quiz.customQuestions.length === 0)) {
      quiz.selectedQuestions = Array.isArray(selectedQuestions) ? selectedQuestions.filter(Boolean) : [];
      if (quiz.selectedQuestions.length > 0) {
        quiz.questionCount = quiz.selectedQuestions.length;
      }
    }

    if (
      questionCount !== undefined &&
      (!quiz.customQuestions || quiz.customQuestions.length === 0) &&
      (!quiz.selectedQuestions || quiz.selectedQuestions.length === 0)
    ) {
      quiz.questionCount = Math.min(Math.max(parseInt(questionCount, 10) || 10, 1), 50);
    }

    if (isPublic !== undefined) quiz.isPublic = Boolean(isPublic);

    if (status !== undefined && ["draft", "open", "live", "ended"].includes(status)) {
      if (status === "open" && (!quiz.roomCode || quiz.status === "ended")) {
        quiz.roomCode = await generateUniqueQuizCode();
      }
      quiz.status = status;
    }

    await quiz.save();

    const populated = await Quiz.findById(quiz._id)
      .populate("topics", "name slug")
      .populate("createdBy", "username");

    res.json(populated);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an arranged quiz
// @route   DELETE /api/quizzes/:id
// @access  Admin
const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findByIdAndDelete(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    res.json({ message: "Quiz deleted" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getOpenQuizzes, getAdminQuizzes, createQuiz, updateQuiz, deleteQuiz };
