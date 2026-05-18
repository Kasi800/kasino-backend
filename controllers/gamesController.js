/*
 * gamesController.js - Controlador para gestión de juegos
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const gamesService = require("../services/gamesService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class GamesController {

  async getGames(req, res) {
    const games = await gamesService.getGames(req.query);
    return res.status(200).json({
      ok: true,
      data: games,
      message: "Games successfully recovered"
    });
  }

  async getGameById(req, res) {
    const id_game = req.params.id;
    const game = await gamesService.getGameById(id_game);
    return res.status(200).json({
      ok: true,
      data: game,
      message: "Game recovered correctly"
    });
  }

  async createGame(req, res) {
    const data = req.body;
    const gameNew = await gamesService.createGame(data);
    return res.status(201).json({
      ok: true,
      data: gameNew,
      message: "Game created correctly"
    });
  }

  async updateGame(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gamesService.updateGame(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Game updated correctly"
    });
  }

  async patchGame(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gamesService.updateGame(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Game updated correctly"
    });
  }

  async deleteGame(req, res) {
    const id_game = req.params.id;
    await gamesService.deleteGame(id_game);
    return res.status(204).send();
  }
}

module.exports = new GamesController();