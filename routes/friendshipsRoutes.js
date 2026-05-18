const express = require("express");
const router = express.Router();

const friendshipsController = require("../controllers/friendshipsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// Usuario autenticado
router.use(authenticateJWT);

// Workflow social
// GET /api/friendships/my/friends
router.get("/my/friends", asyncHandler(friendshipsController.getMyFriends));
// GET /api/friendships/my/requests/incoming
router.get("/my/requests/incoming", asyncHandler(friendshipsController.getMyIncomingRequests));
// GET /api/friendships/my/requests/outgoing
router.get("/my/requests/outgoing", asyncHandler(friendshipsController.getMyOutgoingRequests));
// POST /api/friendships/my/requests
router.post("/my/requests", asyncHandler(friendshipsController.requestFriendship));
// POST /api/friendships/my/requests/:id/accept
router.post("/my/requests/:id/accept", asyncHandler(friendshipsController.acceptFriendship));
// POST /api/friendships/my/requests/:id/decline
router.post("/my/requests/:id/decline", asyncHandler(friendshipsController.declineFriendship));
// DELETE /api/friendships/my/friends/:otherUserIds
router.delete("/my/friends/:otherUserId", asyncHandler(friendshipsController.removeFriend));

// CRUD admin
router.use(authorizeRoles("ADMIN"));
// GET /api/friendships
router.get("/", asyncHandler(friendshipsController.getFriendships));
// GET /api/friendships/:id
router.get("/:id", asyncHandler(friendshipsController.getFriendshipById));
// POST /api/friendships
router.post("/", asyncHandler(friendshipsController.createFriendship));
// PUT /api/friendships/:id
router.put("/:id", asyncHandler(friendshipsController.updateFriendship));
// PATCH /api/friendships/:id
router.patch("/:id", asyncHandler(friendshipsController.patchFriendship));
// DELETE /api/friendships/:id
router.delete("/:id", asyncHandler(friendshipsController.deleteFriendship));

module.exports = router;