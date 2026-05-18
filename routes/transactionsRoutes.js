const express = require("express");
const router = express.Router();

const transactionsController = require("../controllers/transactionsController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const authorizeRoles = require("../middleware/authorizeRoles");

// Seguridad
router.use(authenticateJWT);
router.use(authorizeRoles("ADMIN"));

// GET /api/transactions
router.get(
  "/",
  asyncHandler(transactionsController.getTransactions)
);

// GET /api/transactions/:id
router.get("/:id", asyncHandler(transactionsController.getTransactionById));

// POST /api/transactions
router.post(
  "/",
  asyncHandler(transactionsController.createTransaction)
);

// PUT /api/transactions/:id
router.put(
  "/:id",
  asyncHandler(transactionsController.updateTransaction)
);

// PATCH /api/transactions/:id
router.patch(
  "/:id",
  asyncHandler(transactionsController.patchTransaction)
);

// DELETE /api/transactions/:id
router.delete("/:id", asyncHandler(transactionsController.deleteTransaction));

module.exports = router;