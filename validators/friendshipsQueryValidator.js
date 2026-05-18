/*
 * friendshipsQueryValidator.js - Validador de consultas para Friendships
 */
const queryValidator = require("./queryValidator");
const { friendships } = require("../models");

/** @type {Joi.ObjectSchema} */
const friendshipsQueryValidator = queryValidator(friendships);

module.exports = friendshipsQueryValidator;