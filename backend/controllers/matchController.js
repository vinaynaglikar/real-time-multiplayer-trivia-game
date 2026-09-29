const Match = require("../models/Match");

// @desc    Get logged-in user's match history
// @route   GET /api/matches/history
// @access  Private
const getMyMatchHistory = async (req, res, next) => {
  try {
    const matches = await Match.find({ "players.user": req.user._id }).sort({ playedAt: -1 });
    res.json(matches);
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single match's details
// @route   GET /api/matches/:id
// @access  Private
const getMatchById = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: "Match not found" });
    res.json(match);
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyMatchHistory, getMatchById };
