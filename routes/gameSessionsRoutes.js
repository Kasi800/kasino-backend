const express = require("express");
const router = express.Router();

const gameSessionsController = require("../controllers/gameSessionsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");
const replayController = require("../controllers/replayController");

// Todas requieren usuario autenticado
router.use(authenticateJWT);

// GET /api/game-sessions
router.get("/", asyncHandler(gameSessionsController.getGameSessions));

// GET /api/game-sessions/:id
router.get("/:id", asyncHandler(gameSessionsController.getGameSessionById));

// GET /api/game-sessions/:id/replay
router.get("/:id/replay", asyncHandler(replayController.getReplayBySession));

// POST /api/game-sessions
router.post(
  "/",
  asyncHandler(gameSessionsController.createGameSession)
);

// ADMIN (CRUD)
router.put(
  "/:id",
  authorizeRoles("ADMIN"),
  asyncHandler(gameSessionsController.updateGameSession)
);

router.patch(
  "/:id",
  authorizeRoles("ADMIN"),
  asyncHandler(gameSessionsController.patchGameSession)
);

router.delete(
  "/:id",
  authorizeRoles("ADMIN"),
  asyncHandler(gameSessionsController.deleteGameSession)
);

module.exports = router;