const User = require("../models/User");

// @desc    Global leaderboard, ranked by total score
// @route   GET /api/leaderboard
// @access  Public
const getLeaderboard = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);

    const users = await User.find({ "stats.totalGames": { $gt: 0 } })
      .sort({ "stats.totalScore": -1 })
      .limit(limit)
      .select("username avatar stats");

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      username: user.username,
      avatar: user.avatar,
      totalScore: user.stats.totalScore,
      gamesPlayed: user.stats.totalGames,
      wins: user.stats.wins,
      winPercentage: user.winPercentage,
    }));

    res.json(leaderboard);
  } catch (error) {
    next(error);
  }
};

module.exports = { getLeaderboard };
