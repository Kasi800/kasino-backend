/*
 * usersQueryValidator.js - Validador de consultas para Users
 * Genera el esquema de validación para filtros, paginación y orden
 */
const queryValidator = require("./queryValidator");
const { users } = require("../models");

/** @type {Joi.ObjectSchema} */
const usersQueryValidator = queryValidator(users);

module.exports = usersQueryValidator;