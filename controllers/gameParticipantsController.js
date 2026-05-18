/*
 * gameParticipantsController.js - Controlador para participantes de juego
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const gameParticipantsService = require("../services/gameParticipantsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class GameParticipantsController {
  async getMyGameParticipants(req, res) {
    const result = await gameParticipantsService.getGameParticipantsByUser(req.user.id, req.query);
    return res.status(200).json({ 
      ok: true, 
      data: result, 
      message: "My game participants successfully recovered" 
    });
  }

  async getGameParticipantsByUser(req, res) {
    const result = await gameParticipantsService.getGameParticipantsByUser(req.params.user_id, req.query);
    return res.status(200).json({ 
      ok: true, 
      data: result, 
      message: "My game participants successfully recovered" 
    });
  }

  async getGameParticipants(req, res) {
    const result = await gameParticipantsService.getGameParticipants(req.query);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Game participants successfully recovered"
    });
  }

  async getGameParticipantById(req, res) {
    const id = req.params.id;
    const result = await gameParticipantsService.getGameParticipantById(id);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Game participant recovered correctly"
    });
  }

  async createGameParticipant(req, res) {
    const data = req.body;
    const result = await gameParticipantsService.createGameParticipant(data);
    return res.status(201).json({
      ok: true,
      data: result,
      message: "Game participant created correctly"
    });
  }

  async updateGameParticipant(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gameParticipantsService.updateGameParticipant(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Game participant updated correctly"
    });
  }

  async patchGameParticipant(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await gameParticipantsService.updateGameParticipant(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Game participant updated correctly"
    });
  }

  async deleteGameParticipant(req, res) {
    const id = req.params.id;
    await gameParticipantsService.deleteGameParticipant(id);
    return res.status(204).send();
  }
}

module.exports = new GameParticipantsController();