/**
 * @file walletLedgerService.js
 * @description Orquesta cambios de saldo + registro de transacción de forma atómica.
 */
const ApiError = require("../utils/ApiError.js");
const { sequelize, wallets, transactions } = require("../models/index.js");
const { transactionsSchemaFull } = require("../validators/transactionsBodyValidator.js");
const validate = require("../utils/validate.js");

// Tipos soportados por el modelo transactions
const DEBIT_TYPES = new Set(["WITHDRAW", "BET"]);
const CREDIT_TYPES = new Set(["DEPOSIT", "WIN", "BONUS", "REFUND"]);

class WalletLedgerService {
  /**
   * Aplica un movimiento de saldo y crea la transacción asociada.
   * Si se pasa options.transaction, reutiliza esa transacción externa.
   *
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
  async applyMovement(payload, options = {}) {
    const value = validate(transactionsSchemaFull, payload, { message: `Invalid transaction data`, details: true })

    if (options.transaction) {
      return this._applyMovementInTx(value, options.transaction);
    }
    return sequelize.transaction(async (t) => {
      return this._applyMovementInTx(value, t);
    });
  }

  // -------------------------
  // Interno (con transacción)
  // -------------------------
  async _applyMovementInTx(
    { wallet_id, amount, type, game_session_id = null, description = null },
    t
  ) {
    const delta = Number(amount);
    if (!Number.isFinite(delta)) {
      throw new ApiError("Invalid amount", 400);
    }

    if (!DEBIT_TYPES.has(type) && !CREDIT_TYPES.has(type)) {
      throw new ApiError("Invalid transaction type", 400);
    }

    // Bloqueo pesimista para evitar carreras (balance concurrente)
    const wallet = await wallets.findByPk(wallet_id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!wallet) throw new ApiError("Wallet not found", 404);

    const current = Number(wallet.balance);
    const nextBalance = current + delta;

    if (!Number.isFinite(nextBalance) || nextBalance < 0) {
      throw new ApiError("Insufficient funds", 400);
    }

    await wallet.update({ balance: nextBalance }, { transaction: t });

    const txRow = await transactions.create(
      {
        wallet_id: wallet.id,
        amount: delta,
        type,
        game_session_id: game_session_id || null,
        description: description || null,
      },
      { transaction: t }
    );

    return { wallet, transaction: txRow };
  }
}

module.exports = new WalletLedgerService();