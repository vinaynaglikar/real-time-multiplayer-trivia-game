const User = require("../models/User");
const Question = require("../models/Question");
const Category = require("../models/Category");
const Match = require("../models/Match");

// @desc    List all users (admin user management screen)
// @route   GET /api/admin/users
// @access  Admin
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Promote/demote or otherwise update a user's role
// @route   PUT /api/admin/users/:id/role
// @access  Admin
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!["player", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be 'player' or 'admin'" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user account
// @route   DELETE /api/admin/users/:id
// @access  Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};

// @desc    High-level platform stats for the admin dashboard home screen
// @route   GET /api/admin/stats
// @access  Admin
const getStats = async (req, res, next) => {
  try {
    const [userCount, questionCount, categoryCount, matchCount, topPlayers] = await Promise.all([
      User.countDocuments(),
      Question.countDocuments(),
      Category.countDocuments(),
      Match.countDocuments(),
      User.find({ "stats.totalGames": { $gt: 0 } })
        .sort({ "stats.totalScore": -1 })
        .limit(5)
        .select("username stats.totalScore"),
    ]);

    // Question count per category, used for an "answers by category" style chart
    const questionsByCategory = await Question.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "category" } },
      { $unwind: "$category" },
      { $project: { _id: 0, name: "$category.name", count: 1 } },
    ]);

    // Matches played per day for the last 14 days, used for an activity chart
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const matchesPerDay = await Match.aggregate([
      { $match: { playedAt: { $gte: fourteenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$playedAt" } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      userCount,
      questionCount,
      categoryCount,
      matchCount,
      topPlayers,
      questionsByCategory,
      matchesPerDay,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, updateUserRole, deleteUser, getStats };
