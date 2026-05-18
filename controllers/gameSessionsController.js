/*
 * gameSessionsController.js - Controlador para gestión de sesiones de juego
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const gameSessionsService = require("../services/gameSessionsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class GameSessionsController {

  async getGameSessions(req, res) {
    const sessions = await gameSessionsService.getGameSessions(req.query);
    return res.status(200).json({
      ok: true,
      data: sessions,
      message: "Game sessions successfully recovered"
    });
  }

  async getGameSessionById(req, res) {
    const id_session = req.params.id;
    const session = await gameSessionsService.getGameSessionById(id_session);
    return res.status(200).json({
      ok: true,
      data: session,
      message: "Game session recovered correctly"
    });
  }

  async createGameSession(req, res) {
    const data = req.body;
    const sessionNew = await gameSessionsService.createGameSession(data);
    return res.status(201).json({
      ok: true,
      data: sessionNew,
      message: "Game session created correctly"
    });
  }

  async updateGameSession(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gameSessionsService.updateGameSession(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Game session updated correctly"
    });
  }

  async patchGameSession(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gameSessionsService.updateGameSession(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Game session updated correctly"
    });
  }

  async deleteGameSession(req, res) {
    const id_session = req.params.id;
    await gameSessionsService.deleteGameSession(id_session);
    return res.status(204).send();
  }
}

module.exports = new GameSessionsController();