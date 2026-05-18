/*
 * gameParticipantsQueryValidator.js - Validador de consultas para Game Participants
 */
const queryValidator = require("./queryValidator");
const { game_participants } = require("../models");

/** @type {Joi.ObjectSchema} */
const gameParticipantsQueryValidator = queryValidator(game_participants);

module.exports = gameParticipantsQueryValidator;