/*
 * authorizeRoles.js - Middleware para control de roles
 */
const ApiError = require("../utils/ApiError");

module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user) return next(new ApiError("Unauthorized", 401));
  if (!allowedRoles.includes(req.user.role)) return next(new ApiError("Forbidden", 403));
  return next();
};