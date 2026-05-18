/*
 * gamesBodyValidator.js - Esquemas de validación para Games
 */
const Joi = require("joi");

/**
 * Esquema completo para Games (POST / PUT)
 */
const gamesSchemaFull = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  type: Joi.string().valid("CARD", "ROULETTE", "SLOT", "DICE").required(),
  min_bet: Joi.number().min(0).precision(2).optional(),
  max_bet: Joi.number().min(0).precision(2).optional(),
  is_active: Joi.boolean().optional(),
  config: Joi.object().optional()
}).unknown(false);

/**
 * Esquema parcial para Games (PATCH)
 */
const gamesSchemaPartial = gamesSchemaFull.fork(
  Object.keys(gamesSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  gamesSchemaFull,
  gamesSchemaPartial
};