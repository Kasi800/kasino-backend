const express = require("express");
const router = express.Router();

const walletsController = require("../controllers/walletsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// Seguridad
router.use(authenticateJWT);
router.use(authorizeRoles("ADMIN"));

// GET /api/wallets
router.get(
  "/",
  asyncHandler(walletsController.getWallets)
);

// GET /api/wallets/:id
router.get("/:id", asyncHandler(walletsController.getWalletById));

// POST /api/wallets
router.post(
  "/",
  asyncHandler(walletsController.createWallet)
);

// PUT /api/wallets/:id
router.put(
  "/:id",
  asyncHandler(walletsController.updateWallet)
);

// PATCH /api/wallets/:id
router.patch(
  "/:id",
  asyncHandler(walletsController.patchWallet)
);

// DELETE /api/wallets/:id
router.delete("/:id", asyncHandler(walletsController.deleteWallet));

module.exports = router;