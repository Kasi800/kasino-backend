const express = require("express");
const router = express.Router();

const gamesController = require("../controllers/gamesController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// GET /api/games
router.get(
  "/",
  asyncHandler(gamesController.getGames)
);

// GET /api/games/:id
router.get("/:id", asyncHandler(gamesController.getGameById));

// ADMIN
// POST /api/games
router.post(
  "/",
  authenticateJWT,
  authorizeRoles("ADMIN"),
  asyncHandler(gamesController.createGame)
);

// PUT /api/games/:id
router.put(
  "/:id",
  authenticateJWT,
  authorizeRoles("ADMIN"),
  asyncHandler(gamesController.updateGame)
);

// PATCH /api/games/:id
router.patch(
  "/:id",
  authenticateJWT,
  authorizeRoles("ADMIN"),
  asyncHandler(gamesController.patchGame)
);

// DELETE /api/games/:id
router.delete(
  "/:id",
  authenticateJWT,
  authorizeRoles("ADMIN"),
  asyncHandler(gamesController.deleteGame)
);

module.exports = router;