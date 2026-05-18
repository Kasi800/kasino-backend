/*
 * authRoutes.js - Rutas de la API para autenticación
 */
const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const asyncHandler = require("../utils/asyncHandler");
const authenticateJWT = require("../middleware/authenticateJWT");
const { loginLimiter, refreshLimiter } = require("../middleware/authRateLimiters");

// POST /api/auth/register
router.post("/register", asyncHandler(authController.register));

// POST /api/auth/login (rate limit específico)
router.post("/login", loginLimiter, asyncHandler(authController.login));

// POST /api/auth/refresh (rotación)
router.post("/refresh", refreshLimiter, asyncHandler(authController.refresh));

// POST /api/auth/logout (revocación)
router.post("/logout", asyncHandler(authController.logout));

// GET /api/auth/protected (ejemplo de ruta protegida)
router.get("/protected", authenticateJWT, (req, res) => {
	res.json({ message: "Authorized access", user: req.user });
});

module.exports = router;