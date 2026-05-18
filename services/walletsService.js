/**
 * @file walletsService.js
 * @description Servicio para gestión de wallets.
 */
const ApiError = require("../utils/ApiError");
const { wallets, users } = require("../models");
const BaseCrudService = require("./baseCrudService");
const { buildSequelizeQuery } = require("../utils/queryUtils");
const idValidator = require("../validators/idValidator");
const walletLedgerService = require("./walletLedgerService");
const walletsQueryValidator = require("../validators/walletsQueryValidator");
const { walletsSchemaFull, walletsSchemaPartial } = require("../validators/walletsBodyValidator");

class WalletsService extends BaseCrudService {
  constructor() {
    super({
      model: wallets,
      entityName: "wallets",
      queryValidator: walletsQueryValidator,
      schemaFull: walletsSchemaFull,
      schemaPartial: walletsSchemaPartial,
      idField: "id",
    });
  }

  async beforeCreate(value) {
    const user = await users.findByPk(value.user_id);
    if (!user) throw new ApiError("User not found", 404);
  }

  async beforeUpdate(value) {
    if(value.user_id) {
      const user = await users.findByPk(value.user_id);
      if (!user) throw new ApiError("User not found", 404);
    }
  }

  /**
   * Lista wallets con filtros/paginación.
   * @param {Object} queryParams - Filtros/paginación/orden.
   * @returns {Promise<{rows: Object[], count: number}>}
   */
  async getWallets(queryParams) {
    return this.list(queryParams);
  }

  /**
   * Obtiene wallet por ID.
   * @param {string|number} id_wallet - ID de la Wallet.
   * @returns {Promise<Object>}
   */
  async getWalletById(id_wallet) {
    return this.getById(id_wallet);
  }

  /**
   * Obtiene la wallet de un usuario.
   * @param {string|number} userId - ID del usuario.
   * @param {Object} queryParams - Filtros/paginación/orden.
   * @returns {Promise<Object>}
   */
  async getWalletByUserId(userId, queryParams = {}) {
    queryParams.user_id = userId.toString();
    return this.list(queryParams);
  }

  /**
   * Crea una wallet.
   * @param {Object} data - Datos de la wallet a crear.
   * @returns {Promise<Object>}
   */
  async createWallet(data) {
    return this.create(data);
  }

  /**
   * Actualiza una wallet (PUT/PATCH).
   * @param {string|number} id_wallet - ID de la wallet.
   * @param {Object} data - Datos a actualizar.
   * @param {boolean} isPartial
   * @returns {Promise<number>} Filas actualizadas.
   */
  async updateWallet(id_wallet, data, isPartial = false) {
    if (Object.prototype.hasOwnProperty.call(data, "balance")) {
      throw new ApiError(
        "Use applyWalletMovement() to change balance with transaction audit",
        400
      );
    }

    return this.update(id_wallet, data, isPartial);
  }

  /**
   * Elimina una wallet por ID.
   * @param {string|number} id_wallet - ID de la wallet.
   * @returns {Promise<number>} Filas eliminadas.
   */
  async deleteWallet(id_wallet) {
    return this.delete(id_wallet);
  }


  /**
   * Movimiento financiero (saldo + transacción) en un único punto.
   * @param {Object} payload
   * @param {number|string} payload.wallet_id
   * @param {number|string} payload.amount - importe (negativo o positivo)
   * @param {string} payload.type - DEPOSIT|WITHDRAW|BET|WIN|BONUS|REFUND
   * @param {number|string|null} [payload.game_session_id]
   * @param {string|null} [payload.description]
   * @param {Object} [options]
   * @param {Object} [options.transaction] - Sequelize transaction (opcional)
   * @returns {Promise<{wallet: Object, transaction: Object}>}
   */
  async applyWalletMovement(payload, options = {}) {
    return walletLedgerService.applyMovement(payload, options);
  }

}

module.exports = new WalletsService();