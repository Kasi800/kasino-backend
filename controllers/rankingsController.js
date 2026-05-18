/*
 * rankingsController.js - Controlador de rankings
 * Expone rankings globales y por juego.
 */
const rankingsService = require("../services/rankingsService");
const ApiError = require("../utils/ApiError");

class RankingsController {

  async getGlobal(req, res) {
    const limit = req.query?.limit;
    const data = await rankingsService.getGlobalRanking({ limit });

    return res.status(200).json({
      ok: true,
      data,
      message: "Global ranking recovered correctly",
    });
  }

  async getByGame(req, res) {
    const { gameId } = req.params;
    if (!gameId) throw new ApiError("gameId is required", 400);

    const limit = req.query?.limit;
    const data = await rankingsService.getRankingByGame(gameId, { limit });

    return res.status(200).json({
      ok: true,
      data,
      message: "Game ranking recovered correctly",
    });
  }
}

module.exports = new RankingsController();