/*
 * authBodyValidator.js - Esquemas de validación para Auth (register/login)
 */
const Joi = require("joi");

// Mínimo 10, 1 mayúscula, 1 minúscula, 1 número, 1 símbolo, sin espacios
const strongPassword = Joi.string()
  .min(10)
  .max(128)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])\S+$/)
  .messages({
    "string.pattern.base":
      "Password must include uppercase, lowercase, number, symbol and no spaces"
  });

const registerSchema = Joi.object({
  username: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().max(100).required(),
  password: strongPassword.required(),
  avatar_url: Joi.string().max(255).optional()
}).unknown(false);

const loginSchema = Joi.object({
  email: Joi.string().email().max(100).required(),
  password: Joi.string().min(10).max(128).required()
}).unknown(false);

// Refresh/Logout: si usas cookie puede ir vacío, si no, token en body
const refreshSchema = Joi.object({
  refreshToken: Joi.string().min(20).max(500).optional()
}).unknown(false);

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema
};