const mongoose = require("mongoose");

// Points awarded per difficulty. Kept centrally so scoring logic in the
// socket handler and any admin preview stays consistent.
const DIFFICULTY_POINTS = { easy: 10, medium: 20, hard: 30 };

const questionSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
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
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Auto-assign points based on difficulty unless explicitly overridden.
questionSchema.pre("validate", function (next) {
  if (!this.points || this.isModified("difficulty")) {
    this.points = DIFFICULTY_POINTS[this.difficulty] || 20;
  }
  next();
});

questionSchema.statics.DIFFICULTY_POINTS = DIFFICULTY_POINTS;

module.exports = mongoose.model("Question", questionSchema);
