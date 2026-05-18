/*
 * transactionsBodyValidator.js - Esquemas de validación para Transactions
 */
const Joi = require("joi");

/**
 * Esquema completo para Transactions (POST / PUT)
 */
const transactionsSchemaFull = Joi.object({
  wallet_id: Joi.number().integer().min(1).required(),
  amount: Joi.number().precision(2).required(),
  type: Joi.string().valid("DEPOSIT", "WITHDRAW", "BET", "WIN", "BONUS", "REFUND").required(),
  game_session_id: Joi.number().integer().min(1).optional(),
  description: Joi.string().max(255).optional()
}).unknown(false);

/**
 * Esquema parcial para Transactions (PATCH)
 */
const transactionsSchemaPartial = transactionsSchemaFull.fork(
  Object.keys(transactionsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  transactionsSchemaFull,
  transactionsSchemaPartial
};