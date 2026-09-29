const express = require("express");
const { getMyMatchHistory, getMatchById } = require("../controllers/matchController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/history", protect, getMyMatchHistory);
router.get("/:id", protect, getMatchById);

module.exports = router;
