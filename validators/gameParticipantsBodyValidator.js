/*
 * gameParticipantsBodyValidator.js - Esquemas de validación para Game Participants
 */
const Joi = require("joi");

/**
 * Esquema completo para Game Participants (POST / PUT)
 */
const gameParticipantsSchemaFull = Joi.object({
  game_session_id: Joi.number().integer().min(1).required(),
  user_id: Joi.number().integer().min(1).required(),
  bet_amount: Joi.number().min(0).precision(2).optional(),
  win_amount: Joi.number().min(0).precision(2).optional(),
  player_state: Joi.object().optional()
}).unknown(false);

/**
 * Esquema parcial para Game Participants (PATCH)
 */
const gameParticipantsSchemaPartial = gameParticipantsSchemaFull.fork(
  Object.keys(gameParticipantsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  gameParticipantsSchemaFull,
  gameParticipantsSchemaPartial
};