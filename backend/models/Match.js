const mongoose = require("mongoose");

const playerResultSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    username: String,
    score: { type: Number, default: 0 },
    correctAnswers: { type: Number, default: 0 },
    wrongAnswers: { type: Number, default: 0 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    categoryName: String, // denormalized so history still reads fine if category is later deleted
    difficulty: { type: String, enum: ["easy", "medium", "hard", "mixed"], default: "mixed" },
    questionCount: { type: Number, default: 0 },
    players: [playerResultSchema],
    winner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    winnerUsername: String,
    playedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Match", matchSchema);
