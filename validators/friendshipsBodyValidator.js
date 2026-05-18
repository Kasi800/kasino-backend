/*
 * friendshipsBodyValidator.js - Esquemas de validación para Friendships
 */
const Joi = require("joi");

/**
 * Esquema completo para Friendships (POST / PUT)
 */
const friendshipsSchemaFull = Joi.object({
  requester_id: Joi.number().integer().min(1).required(),
  receiver_id: Joi.number().integer().min(1).required(),
  status: Joi.string().valid("PENDING", "ACCEPTED", "BLOCKED", "DECLINED").optional()
}).unknown(false);

/**
 * Esquema parcial para Friendships (PATCH)
 */
const friendshipsSchemaPartial = friendshipsSchemaFull.fork(
  Object.keys(friendshipsSchemaFull.describe().keys),
  (schema) => schema.optional()
).min(1);

module.exports = {
  friendshipsSchemaFull,
  friendshipsSchemaPartial
};