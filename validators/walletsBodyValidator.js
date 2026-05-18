/*
 * walletsBodyValidator.js - Esquemas de validación para Wallets
 */
const Joi = require("joi");

/**
 * Esquema completo para Wallets (POST / PUT)
 */
const walletsSchemaFull = Joi.object({
  user_id: Joi.number().integer().min(1).required(),
  balance: Joi.number().min(0).precision(2).optional(),
  currency: Joi.string().max(10).optional()
}).unknown(false);

/**
 * Esquema parcial para Wallets (PATCH)
 */
const walletsSchemaPartial = walletsSchemaFull.fork(
  Object.keys(walletsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  walletsSchemaFull,
  walletsSchemaPartial
};