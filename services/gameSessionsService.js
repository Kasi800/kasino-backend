/**
 * @file game_sessionsService.js
 * @description Servicio para gestión de sesiones de juego
 */
const { game_sessions, games, users } = require("../models");
const BaseCrudService = require("./baseCrudService");
const gameSessionsQueryValidator = require("../validators/gameSessionsQueryValidator");
const { gameSessionsSchemaFull, gameSessionsSchemaPartial } = require("../validators/gameSessionsBodyValidator");

// ============================================================
// CLASE DE SERVICIO
// ============================================================
class GameSessionsService extends BaseCrudService {
  constructor() {
    super({
      model: game_sessions,
      entityName: "game_sessions",
      queryValidator: gameSessionsQueryValidator,
      schemaFull: gameSessionsSchemaFull,
      schemaPartial: gameSessionsSchemaPartial,
      idField: "id",
    });
  }

  async getGameSessions(queryParams) {
    return this.list(queryParams, null, [
      {
        model: games,
        as: "game",
        attributes: ["name"],
      }
    ]);
  }

  async getGameSessionById(id_session) {
    return this.getById(id_session);
  }

  async createGameSession(data) {
    return this.create(data);
  }

  async updateGameSession(id_session, data, isPartial = false) {
    return this.update(id_session, data, isPartial);
  }

  async deleteGameSession(id_session) {
    return this.delete(id_session);
  }
}

module.exports = new GameSessionsService();