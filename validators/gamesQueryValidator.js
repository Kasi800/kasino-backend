/*
 * gamesQueryValidator.js - Validador de consultas para Games
 */
const queryValidator = require("./queryValidator");
const { games } = require("../models");

/** @type {Joi.ObjectSchema} */
const gamesQueryValidator = queryValidator(games);

module.exports = gamesQueryValidator;