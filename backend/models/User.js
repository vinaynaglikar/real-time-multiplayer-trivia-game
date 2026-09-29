const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false, // never return password by default on queries
    },
    role: {
      type: String,
      enum: ["player", "admin"],
      default: "player",
    },
    avatar: {
      type: String,
      default: "", // placeholder for future Cloudinary/avatar support
    },
    // Aggregate stats kept on the user doc so the leaderboard and player
    // dashboard can be read with a single query instead of recomputing
    // from the full match history every time.
    stats: {
      totalGames: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      totalScore: { type: Number, default: 0 },
      highestScore: { type: Number, default: 0 },
      correctAnswers: { type: Number, default: 0 },
      totalAnswers: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Hash the password before saving, but only if it was modified/newly set.
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Derived fields useful for the dashboard/leaderboard UI.
userSchema.virtual("winPercentage").get(function () {
  if (!this.stats || this.stats.totalGames === 0) return 0;
  return Math.round((this.stats.wins / this.stats.totalGames) * 100);
});

userSchema.virtual("accuracy").get(function () {
  if (!this.stats || this.stats.totalAnswers === 0) return 0;
  return Math.round((this.stats.correctAnswers / this.stats.totalAnswers) * 100);
});

userSchema.set("toJSON", { virtuals: true });
userSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("User", userSchema);
