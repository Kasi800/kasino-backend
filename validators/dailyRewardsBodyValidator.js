/*
 * dailyRewardsBodyValidator.js - Esquemas de validación para Daily Rewards
 */
const Joi = require("joi");

/**
 * Esquema completo para Daily Rewards (POST / PUT)
 */
const dailyRewardsSchemaFull = Joi.object({
  user_id: Joi.number().integer().min(1).required(),
  streak_count: Joi.number().integer().min(1).optional()
}).unknown(false);

/**
 * Esquema parcial para Daily Rewards (PATCH)
 */
const dailyRewardsSchemaPartial = dailyRewardsSchemaFull.fork(
  Object.keys(dailyRewardsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  dailyRewardsSchemaFull,
  dailyRewardsSchemaPartial
};