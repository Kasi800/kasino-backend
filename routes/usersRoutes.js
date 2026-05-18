const express = require("express");
const router = express.Router();

const usersController = require("../controllers/usersController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// Seguridad
router.use(authenticateJWT);
router.use(authorizeRoles("ADMIN"));

// GET /api/users
router.get(
  "/",
  asyncHandler(usersController.getUsers)
);

// GET /api/users/:id
router.get("/:id", asyncHandler(usersController.getUserById));

// POST /api/users
router.post(
  "/",
  asyncHandler(usersController.createUser)
);

// PUT /api/users/:id
router.put(
  "/:id",
  asyncHandler(usersController.updateUser)
);

// PATCH /api/users/:id
router.patch(
  "/:id",
  asyncHandler(usersController.patchUser)
);

// DELETE /api/users/:id
router.delete("/:id", asyncHandler(usersController.deleteUser));

module.exports = router;