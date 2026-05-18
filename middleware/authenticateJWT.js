/*
 * authenticateJWT.js - Middleware de autenticación JWT
 */
const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");
const { auth } = require("../config/config.js");

module.exports = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return next(new ApiError("Unauthorized", 401));
    }

    const payload = jwt.verify(token, auth.jwtSecret, {
      issuer: auth.jwtIssuer,
      audience: auth.jwtAudience
    });

    // Adjuntar identidad al request
    req.user = {
      id: payload.sub,
      username: payload.username,
      role: payload.role
    };

    return next();
  } catch (err) {
    // Token inválido / expirado -> 401
    return next(new ApiError("Unauthorized", 401));
  }
};