const User = require("../models/User");
const Match = require("../models/Match");

// @desc    Get the logged-in player's dashboard data (stats + recent matches)
// @route   GET /api/users/dashboard
// @access  Private
const getDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const recentMatches = await Match.find({ "players.user": req.user._id })
      .sort({ playedAt: -1 })
      .limit(10);

    const averageScore =
      user.stats.totalGames > 0 ? Math.round(user.stats.totalScore / user.stats.totalGames) : 0;

    res.json({
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      stats: {
        ...user.stats.toObject(),
        averageScore,
        winPercentage: user.winPercentage,
        accuracy: user.accuracy,
      },
      recentMatches,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own profile (username/avatar)
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (req.body.username) user.username = req.body.username;
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    await user.save();
    res.json({ _id: user._id, username: user.username, email: user.email, avatar: user.avatar });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard, updateProfile };
