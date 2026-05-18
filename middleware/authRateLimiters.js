/*
 * authRateLimiters.js - Rate limiters específicos para autenticación
 */
const rateLimit = require("express-rate-limit");
const ApiError = require("../utils/ApiError");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5,                   // 5 intentos por ventana
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => next(new ApiError("Too many login attempts, try later", 429))
});

const refreshLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => next(new ApiError("Too many refresh attempts, try later", 429))
});

module.exports = { loginLimiter, refreshLimiter };