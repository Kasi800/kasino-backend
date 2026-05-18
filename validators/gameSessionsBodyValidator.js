/*
 * gameSessionsBodyValidator.js - Esquemas de validación para Game Sessions
 */
const Joi = require("joi");

/**
 * Esquema completo para Game Sessions (POST / PUT)
 */
const gameSessionsSchemaFull = Joi.object({
  game_id: Joi.number().integer().min(1).required(),
  created_by: Joi.number().integer().min(1).required(),
  status: Joi.string().valid("WAITING", "ACTIVE", "FINISHED", "CANCELED").optional(),
  start_time: Joi.date().optional(),
  end_time: Joi.date().optional(),
  table_state: Joi.object().optional()
}).unknown(false);

/**
 * Esquema parcial para Game Sessions (PATCH)
 */
const gameSessionsSchemaPartial = gameSessionsSchemaFull.fork(
  Object.keys(gameSessionsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  gameSessionsSchemaFull,
  gameSessionsSchemaPartial
};