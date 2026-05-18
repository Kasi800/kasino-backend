/*
 * dailyRewardsQueryValidator.js - Validador de consultas para Daily Rewards
 */
const queryValidator = require("./queryValidator");
const { daily_rewards } = require("../models");

/** @type {Joi.ObjectSchema} */
const dailyRewardsQueryValidator = queryValidator(daily_rewards);

module.exports = dailyRewardsQueryValidator;