// routes/gameParticipantsRoutes.js
const express = require("express");
const router = express.Router();

const gameParticipantsController = require("../controllers/gameParticipantsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// Usuario autenticado
router.use(authenticateJWT);

// GET /api/game-participants/my
router.get("/my", asyncHandler(gameParticipantsController.getMyGameParticipants));

// CRUD admin
router.use(authorizeRoles("ADMIN"));

// GET /api/game-participants
router.get("/", asyncHandler(gameParticipantsController.getGameParticipants));
// GET /api/game-participants/:id
router.get("/:id", asyncHandler(gameParticipantsController.getGameParticipantById));
// POST /api/game-participants
router.post("/", asyncHandler(gameParticipantsController.createGameParticipant));
// PUT /api/game-participants/:id
router.put("/:id", asyncHandler(gameParticipantsController.updateGameParticipant));
// PATCH /api/game-participants/:id
router.patch("/:id", asyncHandler(gameParticipantsController.patchGameParticipant));
// DELETE /api/game-participants/:id
router.delete("/:id", asyncHandler(gameParticipantsController.deleteGameParticipant));

module.exports = router;