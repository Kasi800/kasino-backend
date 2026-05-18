/**
 * @file gamesService.js
 * @description Servicio para gestión de juegos
 */
const { games } = require("../models");
const BaseCrudService = require("./baseCrudService");
const gamesQueryValidator = require("../validators/gamesQueryValidator");
const { gamesSchemaFull, gamesSchemaPartial } = require("../validators/gamesBodyValidator");

class GamesService extends BaseCrudService {
  constructor() {
    super({
      model: games,
      entityName: "games",
      queryValidator: gamesQueryValidator,
      schemaFull: gamesSchemaFull,
      schemaPartial: gamesSchemaPartial,
      idField: "id",
    });
  }

  async getGames(queryParams) {
    return this.list(queryParams);
  }

  async getGameById(id_game) {
    return this.getById(id_game);
  }

  async createGame(data) {
    return this.create(data);
  }

  async updateGame(id_game, data, isPartial = false) {
    return this.update(id_game, data, isPartial);
  }

  async deleteGame(id_game) {
    return this.delete(id_game);
  }
}

module.exports = new GamesService();