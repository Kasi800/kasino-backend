const express = require("express");
const router = express.Router();

const authenticateJWT = require("../middleware/authenticateJWT");
const asyncHandler = require("../utils/asyncHandler");

const walletsController = require("../controllers/walletsController");
const transactionsController = require("../controllers/transactionsController");
const authController = require("../controllers/authController");
const usersController = require("../controllers/usersController");

// Todas las rutas /me requieren JWT
router.use(authenticateJWT);

// GET /api/me/wallet
router.get(
  "/wallet",
  asyncHandler(walletsController.getMyWallet)
);

// GET /api/me/wallet/transactions
router.get(
  "/wallet/transactions",
  asyncHandler(transactionsController.getMyTransactions)
);

// GET /api/me/profile
router.get(
  "/profile",
  asyncHandler(authController.me)
);

// PATCH /api/me/profile
router.patch(
  "/profile",
  asyncHandler(authController.updateMe)
);

// GET /api/users/search
router.get("/users/search", asyncHandler(usersController.searchUsersForMe));

module.exports = router;