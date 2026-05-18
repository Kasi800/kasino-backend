/*
 * walletsQueryValidator.js - Validador de consultas para Wallets
 */
const queryValidator = require("./queryValidator");
const { wallets } = require("../models");

/** @type {Joi.ObjectSchema} */
const walletsQueryValidator = queryValidator(wallets);

module.exports = walletsQueryValidator;