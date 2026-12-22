const mongoose = require("mongoose");
const Question = require("./Question");

const DIFFICULTY_POINTS = Question.DIFFICULTY_POINTS || { easy: 10, medium: 20, hard: 30 };

const customQuestionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => arr.length >= 2 && arr.length <= 6,
        message: "A question needs between 2 and 6 options",
      },
    },
    correctAnswerIndex: { type: Number, required: true, min: 0 },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    points: { type: Number, default: 20 },
  },
  { _id: true }
);

customQuestionSchema.pre("validate", function (next) {
  if (!this.points || this.isModified("difficulty")) {
    this.points = DIFFICULTY_POINTS[this.difficulty] || 20;
  }
  next();
});

const quizSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    topics: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    difficulty: {
      type: String,
      enum: ["mixed", "easy", "medium", "hard"],
      default: "mixed",
    },
    questionCount: { type: Number, default: 10, min: 1, max: 50 },
    timeLimit: { type: Number, default: 20, min: 15, max: 30 },
    selectedQuestions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }],
    customQuestions: [customQuestionSchema],
    roomCode: { type: String, unique: true, sparse: true, uppercase: true, trim: true },
    status: {
      type: String,
      enum: ["draft", "open", "live", "ended"],
      default: "open",
    },
    isPublic: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", quizSchema);
