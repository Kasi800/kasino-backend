/*
 * replayController.js - Controlador para Replay de sesiones
 * Devuelve los eventos persistidos en MongoDB (Game_Logs) para una sesión.
 */
const ApiError = require("../utils/ApiError");
const { getGameLogsBySession } = require("../ws/gameLogsRepository");

class ReplayController {
  async getReplayBySession(req, res) {
    const { sessionId } = req.params;
    if (!sessionId) throw new ApiError("sessionId is required", 400);

    const events = await getGameLogsBySession(sessionId);

    return res.status(200).json({
      ok: true,
      data: { sessionId: String(sessionId), events },
      message: "Replay recovered correctly",
    });
  }
}

module.exports = new ReplayController();