const express = require("express");
const router = express.Router();

const rankingsController = require("../controllers/rankingsController");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/rankings/global
router.get("/global", asyncHandler(rankingsController.getGlobal));

// GET /api/rankings/by-game/:gameId
router.get("/by-game/:gameId", asyncHandler(rankingsController.getByGame));

module.exports = router;