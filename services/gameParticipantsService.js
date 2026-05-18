/**
 * @file gameParticipantsService.js
 * @description Servicio para gestión de participantes de sesión
 */
const ApiError = require("../utils/ApiError.js");
const { game_participants, game_sessions, users } = require("../models/index.js");
const BaseCrudService = require("./baseCrudService");
const gameParticipantsQueryValidator = require("../validators/gameParticipantsQueryValidator.js");
const {
  gameParticipantsSchemaFull,
  gameParticipantsSchemaPartial
} = require("../validators/gameParticipantsBodyValidator.js");
const { Op } = require("sequelize");
const games = require("../models/games.js");

const ACTIVE_SEAT_STATUSES = ["WAITING", "ACTIVE"];

// ============================================================
// CLASE DE SERVICIO
// ============================================================
class GameParticipantsService extends BaseCrudService {
  constructor() {
    super({
      model: game_participants,
      entityName: "game_participants",
      queryValidator: gameParticipantsQueryValidator,
      schemaFull: gameParticipantsSchemaFull,
      schemaPartial: gameParticipantsSchemaPartial,
      idField: "id",
    });
  }

  async beforeCreate(value) {
    const session = await game_sessions.findByPk(value.game_session_id);
    if (!session) throw new ApiError("Game session not found", 404);

    const user = await users.findByPk(value.user_id);
    if (!user) throw new ApiError("User not found", 404);

    const existingSeat = await game_participants.findOne({
      where: { user_id: value.user_id },
      include: [
        {
          model: game_sessions,
          as: "game_session",
          required: true,
          where: { status: { [Op.in]: ACTIVE_SEAT_STATUSES } },
        },
      ],
    });
    
    if ( existingSeat && Number(existingSeat.game_session_id) !== Number(value.game_session_id) ) {
      throw new ApiError("User already occupies a seat in another active/waiting session", 409);
    }
  }

  async beforeUpdate(id, value, isPartial) {
    if(value.game_session_id) {
      const session = await game_sessions.findByPk(value.game_session_id);
      if (!session) throw new ApiError("Game session not found", 404);
    }

    if(value.user_id) {
      const user = await users.findByPk(value.user_id);
      if (!user) throw new ApiError("User not found", 404);
    }


    if (value.user_id && value.game_session_id) {
      const existingSeat = await game_participants.findOne({
        where: { user_id: value.user_id },
        include: [
          {
            model: game_sessions,
            as: "game_session",
            required: true,
            where: { status: { [Op.in]: ACTIVE_SEAT_STATUSES } },
          },
        ],
      });

      if ( existingSeat && Number(existingSeat.game_session_id) !== Number(value.game_session_id) ) {
        throw new ApiError("User already occupies a seat in another active/waiting session", 409);
      }
    }
  }

  async getGameParticipantsByUser(userId, queryParams = {}) {
    queryParams.user_id = userId.toString();
    return this.list(queryParams);
  }

  async getGameParticipants(queryParams) {
    return this.list(queryParams);
  }

  async getGameParticipantById(id_participant) {
    return this.getById(id_participant);
  }

  async createGameParticipant(data) {
    return this.create(data);
  }

  async updateGameParticipant(id_participant, data, isPartial = false) {
    return this.update(id_participant, data, isPartial);
  }

  async deleteGameParticipant(id_participant) {
    return this.delete(id_participant);
  }
}

module.exports = new GameParticipantsService();