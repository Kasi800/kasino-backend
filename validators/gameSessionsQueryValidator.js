/*
 * gameSessionsQueryValidator.js - Validador de consultas para Game Sessions
 */
const queryValidator = require("./queryValidator");
const { game_sessions } = require("../models");

/** @type {Joi.ObjectSchema} */
const gameSessionsQueryValidator = queryValidator(game_sessions);

module.exports = gameSessionsQueryValidator;