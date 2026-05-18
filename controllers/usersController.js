/*
 * usersController.js - Controlador para gestión de usuarios
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const { users } = require("../models");
const { Op } = require("sequelize");
const usersService = require("../services/usersService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class UsersController {

  async getUsers(req, res) {
    const users = await usersService.getUsers(req.query);
    return res.status(200).json({
      ok: true,
      data: users,
      message: "Users successfully recovered"
    });
  }

  async getUserById(req, res) {
    const id_user = req.params.id;
    const user = await usersService.getUserById(id_user);
    return res.status(200).json({
      ok: true,
      data: user,
      message: "User recovered correctly"
    });
  }

  async createUser(req, res) {
    const data = req.body;
    const userNew = await usersService.createUser(data);
    return res.status(201).json({
      ok: true,
      data: userNew,
      message: "User created correctly"
    });
  }

  async updateUser(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await usersService.updateUser(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "User updated correctly"
    });
  }

  async patchUser(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await usersService.updateUser(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "User updated correctly"
    });
  }

  async deleteUser(req, res) {
    const id_user = req.params.id;
    await usersService.deleteUser(id_user);
    return res.status(204).send();
  }


  async searchUsersForMe(req, res) {
    const q = String(req.query?.query || "").trim();
    if (!q || q.length < 2) {
      return res.status(200).json({ ok: true, data: [], message: "Empty query" });
    }

    const rows = await users.findAll({
      attributes: ["id", "username", "avatar_url"],
      where: {
        username: { [Op.like]: `%${q}%` },
        is_active: true,
      },
      order: [["username", "ASC"]],
      limit: 10,
    });

    return res.status(200).json({ ok: true, data: rows, message: "Users search ok" });
  }
}

module.exports = new UsersController();