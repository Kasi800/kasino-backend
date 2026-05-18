// routes/dailyRewardsRoutes.js
const express = require("express");
const router = express.Router();

const dailyRewardsController = require("../controllers/dailyRewardsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// usuario autenticado
router.use(authenticateJWT);

// GET /api/daily-rewards/me
router.get("/me", asyncHandler(dailyRewardsController.getMyDailyReward));
// PATCH /api/daily-rewards/claim
router.patch("/claim", asyncHandler(dailyRewardsController.claimDailyReward));

// CRUD ADMIN
router.use(authorizeRoles("ADMIN"));

// GET /api/daily-rewards
router.get("/", asyncHandler(dailyRewardsController.getDailyRewards));
// GET /api/daily-rewards/:id
router.get("/:id", asyncHandler(dailyRewardsController.getDailyRewardById));
// POST /api/daily-rewards
router.post("/", asyncHandler(dailyRewardsController.createDailyReward));
// PUT /api/daily-rewards/:id
router.put("/:id", asyncHandler(dailyRewardsController.updateDailyReward));
// PATCH /api/daily-rewards/:id
router.patch("/:id", asyncHandler(dailyRewardsController.patchDailyReward));
// DELETE /api/daily-rewards/:id
router.delete("/:id", asyncHandler(dailyRewardsController.deleteDailyReward));

module.exports = router;