/*
 * transactionsQueryValidator.js - Validador de consultas para Transactions
 */
const queryValidator = require("./queryValidator");
const { transactions } = require("../models");

/** @type {Joi.ObjectSchema} */
const transactionsQueryValidator = queryValidator(transactions);

module.exports = transactionsQueryValidator;