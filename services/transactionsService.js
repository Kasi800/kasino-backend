/**
 * @file transactionsService.js
 * @description Servicio para gestión de transacciones
 */
const ApiError = require("../utils/ApiError");
const { transactions, wallets, game_sessions, users, games } = require("../models");
const BaseCrudService = require("./baseCrudService");
const transactionsQueryValidator = require("../validators/transactionsQueryValidator.js");
const {
  transactionsSchemaFull,
  transactionsSchemaPartial
} = require("../validators/transactionsBodyValidator.js");
const { buildSequelizeQuery } = require("../utils/queryUtils.js");

// ============================================================
// CLASE DE SERVICIO
// ============================================================
class TransactionsService extends BaseCrudService {
  constructor() {
    super({
      model: transactions,
      entityName: "transactions",
      queryValidator: transactionsQueryValidator,
      schemaFull: transactionsSchemaFull,
      schemaPartial: transactionsSchemaPartial,
      idField: "id",
    });
  }

  async beforeCreate(value) {
    const wallet = await wallets.findByPk(value.wallet_id);
    if (!wallet) throw new ApiError("Wallet not found", 404);

    if (value.game_session_id) {
      const session = await game_sessions.findByPk(value.game_session_id);
      if (!session) throw new ApiError("Game session not found", 404);
    }
  }

  async beforeUpdate(value) {
    if(value.wallet_id) {
      const wallet = await wallets.findByPk(value.wallet_id);
      if (!wallet) throw new ApiError("Wallet not found", 404);
    }

    if (value.game_session_id) {
      const session = await game_sessions.findByPk(value.game_session_id);
      if (!session) throw new ApiError("Game session not found", 404);
    }
  }

  async getTransactions(queryParams) {
    return this.list(queryParams, null, [
      { 
        model: wallets, 
        as: "wallet", 
        include: [{ model: users, as: "user", attributes: ["username"] }],
        attributes: ["user_id"]
      }, 
      { 
        model: game_sessions, 
        as: "game_session",
        include: [{ model: games, as: "game", attributes: ["name"] }],
        attributes: ["game_id"]
      }]);
  }

  async getTransactionById(id_transaction) {
    return this.getById(id_transaction);
  }

  async getTransactionsByUserWallet(userId, queryParams = {}) {
    const wallet = await wallets.findOne({ where: { user_id: userId } });
    if (!wallet) throw new ApiError("Wallet not found", 404);

    queryParams.wallet_id = wallet.id.toString();

    return this.list(queryParams);
  }

  async createTransaction(data) {
    return this.create(data);
  }

  async updateTransaction(id_transaction, data, isPartial = false) {
    return this.update(id_transaction, data, isPartial);
  }

  async deleteTransaction(id_transaction) {
    return this.delete(id_transaction);
  }
}

module.exports = new TransactionsService();