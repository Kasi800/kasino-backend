/*
 * usersBodyValidator.js - Esquemas de validación para Users
 * Define reglas de integridad para creación y edición de usuarios
 */
const Joi = require("joi");

// ============================================================
// ESQUEMAS DE VALIDACIÓN (JOI)
// ============================================================

/**
 * Esquema completo para Users (POST / PUT)
 */
const usersSchemaFull = Joi.object({
  username: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().max(100).required(),
  password_hash: Joi.string().min(10).max(255).required(),
  avatar_url: Joi.string().max(255).optional(),
  role: Joi.string().valid("USER", "ADMIN").optional(),
  is_active: Joi.boolean().optional()
}).unknown(false);

/**
 * Esquema parcial para Users (PATCH)
 */
const usersSchemaPartial = usersSchemaFull.fork(
  Object.keys(usersSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  usersSchemaFull,
  usersSchemaPartial
};