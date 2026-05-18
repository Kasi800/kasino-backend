const Joi = require("joi");

const updateProfileSchema = Joi.object({
  username: Joi.string().min(2).max(50).optional(),
  avatar_url: Joi.string().max(255).allow(null).optional()
}).min(1).unknown(false);

module.exports = { updateProfileSchema };