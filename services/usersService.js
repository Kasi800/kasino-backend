/**
 * @file usersService.js
 * @description Servicio para gestión de usuarios (CRUD administrativo).
 */
const { users } = require("../models");
const BaseCrudService = require("./baseCrudService");
const usersQueryValidator = require("../validators/usersQueryValidator");
const { 
  usersSchemaFull, 
  usersSchemaPartial 
} = require("../validators/usersBodyValidator");

// ============================================================
// CLASE DE SERVICIO
// ============================================================
class UsersService extends BaseCrudService {
  constructor() {
    super({
      model: users,
      entityName: "users",
      queryValidator: usersQueryValidator,
      schemaFull: usersSchemaFull,
      schemaPartial: usersSchemaPartial,
      idField: "id",
    });
  }

  /**
   * Devuelve usuarios con filtros/paginación.
   * @param {Object} queryParams - Filtros/paginación/orden.
   * @returns {Promise<{rows: Object[], count: number}>}
   */
  async getUsers(queryParams = {}) {
    return this.list(queryParams, { exclude: ["password_hash"] });
  }

  /**
   * Obtiene un usuario por ID.
   * @param {string|number} id_user - ID del usuario.
   * @returns {Promise<Object>}
   */
  async getUserById(id_user) {
    return this.getById(id_user, { exclude: ["password_hash"] });
  }

  /**
   * Crea un usuario (uso administrativo).
   * @param {Object} data - Datos del usuario (p.ej. username, email, password_hash, role, is_active).
   * @returns {Promise<Object>} Usuario creado (sin password_hash).
   */
  async createUser(data) {
    return this.create(data);
  }

  /**
   * Actualiza un usuario (PUT/PATCH).
   * @param {string|number} id_user - ID del usuario.
   * @param {Object} data - Datos a actualizar.
   * @returns {Promise<number>} Número de filas actualizadas.
   */
  async updateUser(id_user, data, isPartial = false) {
    return this.update(id_user, data, isPartial);
  }

  /**
   * Elimina un usuario por ID.
   * @param {string|number} id_user - ID del usuario.
   * @returns {Promise<number>} Filas eliminadas.
   */
  async deleteUser(id_user) {
    return this.delete(id_user);
  }
}

module.exports = new UsersService();