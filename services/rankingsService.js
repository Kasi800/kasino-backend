/**
 * @file rankingsService.js
 * @description Servicio para rankings globales y por juego.
 *
 * Cálculo de clasificaciones globales.
 */
const { game_participants, users, game_sessions } = require("../models");
const { Sequelize } = require("sequelize");

class RankingsService {
  /**
   * Ranking global basado en SUM(win_amount) por usuario.
   * @param {Object} options
   * @param {number} [options.limit=50] - Máximo de filas devueltas (max 1000).
   * @returns {Promise<Array>}
   */
  async getGlobalRanking({ limit = 50 } = {}) {
    const safeLimit = Math.min(Number(limit) || 50, 1000);

    const rows = await game_participants.findAll({
      attributes: [
        "user_id",
        [Sequelize.fn("SUM", Sequelize.col("win_amount")), "total_win_amount"],
        [Sequelize.fn("SUM", Sequelize.col("bet_amount")), "total_bet_amount"],
        [Sequelize.fn("COUNT", Sequelize.col("game_session_id")), "sessions_played"],
      ],
      include: [
        {
          model: users,
          as: "user",
          attributes: ["id", "username", "avatar_url"],
        },
      ],
      group: ["user_id", "user.id"],
      order: [[Sequelize.literal("total_win_amount"), "DESC"]],
      limit: safeLimit,
    });

    return rows;
  }

  /**
   * Ranking por juego (gameId) basado en SUM(win_amount) por usuario.
   * @param {number|string} gameId
   * @param {Object} options
   * @param {number} [options.limit=50]
   * @returns {Promise<Array>}
   */
  async getRankingByGame(gameId, { limit = 50 } = {}) {
    const safeLimit = Math.min(Number(limit) || 50, 1000);

    const rows = await game_participants.findAll({
      attributes: [
        "user_id",
        [Sequelize.fn("SUM", Sequelize.col("win_amount")), "total_win_amount"],
        [Sequelize.fn("SUM", Sequelize.col("bet_amount")), "total_bet_amount"],
        [Sequelize.fn("COUNT", Sequelize.col("game_session_id")), "sessions_played"],
      ],
      include: [
        {
          model: users,
          as: "user",
          attributes: ["id", "username", "avatar_url"],
        },
        {
          model: game_sessions,
          as: "game_session",
          attributes: [],
          where: { game_id: Number(gameId) },
        },
      ],
      group: ["user_id", "user.id"],
      order: [[Sequelize.literal("total_win_amount"), "DESC"]],
      limit: safeLimit,
    });

    return rows;
  }
}

module.exports = new RankingsService();