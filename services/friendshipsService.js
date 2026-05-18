/**
 * @file friendshipsService.js
 * @description Servicio para gestión de amistades
 */
const { friendships, users } = require("../models");
const BaseCrudService = require("./baseCrudService");
const friendshipsQueryValidator = require("../validators/friendshipsQueryValidator.js");
const { 
  friendshipsSchemaFull, 
  friendshipsSchemaPartial 
} = require("../validators/friendshipsBodyValidator.js");
const ApiError = require("../utils/ApiError.js");
const { Op } = require("sequelize");

const STATUS = Object.freeze({
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
  BLOCKED: "BLOCKED",
});


// ============================================================
// CLASE DE SERVICIO
// ============================================================
class FriendshipsService extends BaseCrudService {
  constructor() {
    super({
      model: friendships,
      entityName: "friendships",
      queryValidator: friendshipsQueryValidator,
      schemaFull: friendshipsSchemaFull,
      schemaPartial: friendshipsSchemaPartial,
      idField: "id",
    });
  }

  async beforeCreate(value) {
    if (Number(value.requester_id) === Number(value.receiver_id)) {
      throw new ApiError("Cannot create friendship with self", 400);
    }

    const requester = await users.findByPk(value.requester_id);
    if (!requester) throw new ApiError("Requester user not found", 404);

    const receiver = await users.findByPk(value.receiver_id);
    if (!receiver) throw new ApiError("Receiver user not found", 404);
  }

  async beforeUpdate(id, value, isPartial) {
    if (Number(value.requester_id) === Number(value.receiver_id)) {
      throw new ApiError("Cannot create friendship with self", 400);
    }

    if(value.requester_id) {
      const requester = await users.findByPk(value.requester_id);
      if (!requester) throw new ApiError("Requester user not found", 404);
    }

    if(value.receiver_id) {
      const receiver = await users.findByPk(value.receiver_id);
      if (!receiver) throw new ApiError("Receiver user not found", 404);
    }
  }

  async requestFriendship(requesterId, receiverId) {
    if (!receiverId) throw new ApiError("receiver_id is required", 400);
    if (Number(requesterId) === Number(receiverId)) throw new ApiError("Cannot add yourself", 400);

    const receiver = await users.findByPk(receiverId);
    if (!receiver) throw new ApiError("Receiver user not found", 404);

    // Evitar duplicados en cualquier dirección
    const existing = await friendships.findOne({
      where: {
        [Op.or]: [
          { requester_id: requesterId, receiver_id: receiverId },
          { requester_id: receiverId, receiver_id: requesterId },
        ],
      },
    });

    if (existing) {
      // Si ya son amigos
      if (existing.status === STATUS.ACCEPTED) return existing;

      // Si hay una solicitud pendiente (en cualquier dirección), devolverla
      if (existing.status === STATUS.PENDING) return existing;

      // Si está bloqueado, no permitir
      if (existing.status === STATUS.BLOCKED) throw new ApiError("Friendship is blocked", 403);

      // Si fue declinada, se puede reabrir desde requester->receiver
      if (existing.status === STATUS.DECLINED) {
        const sameDirection =
          Number(existing.requester_id) === Number(requesterId) &&
          Number(existing.receiver_id) === Number(receiverId)

        if (sameDirection) {
          await this.update(existing.id, { status: STATUS.PENDING }, true);
          return this.getById(existing.id);
        }

        await this.delete(existing.id);
        return this.create({
          requester_id: requesterId,
          receiver_id: receiverId,
          status: STATUS.PENDING,
        });
      }

      return existing;
    }

    return this.create({
      requester_id: requesterId,
      receiver_id: receiverId,
      status: STATUS.PENDING,
    });
  }

  async acceptRequest(requestId, actingUserId) {
    const row = await this.getById(requestId);

    if (Number(row.receiver_id) !== Number(actingUserId)) {
      throw new ApiError("Only receiver can accept", 403);
    }
    if (row.status !== STATUS.PENDING) throw new ApiError("Request is not pending", 409);

    await this.update(requestId, { status: STATUS.ACCEPTED }, true);
    return this.getById(requestId);
  }

  async declineRequest(requestId, actingUserId) {
    const row = await this.getById(requestId);

    if (Number(row.receiver_id) !== Number(actingUserId)) {
      throw new ApiError("Only receiver can decline", 403);
    }
    if (row.status !== STATUS.PENDING) throw new ApiError("Request is not pending", 409);

    await this.update(requestId, { status: STATUS.DECLINED }, true);
    return this.getById(requestId);
  }

  async removeFriend(userId, otherUserId) {
    // Borra relación aceptada (en cualquier dirección)
    const row = await friendships.findOne({
      where: {
        status: STATUS.ACCEPTED,
        [Op.or]: [
          { requester_id: userId, receiver_id: otherUserId },
          { requester_id: otherUserId, receiver_id: userId },
        ],
      },
    });
    if (!row) throw new ApiError("Friendship not found", 404);

    await this.delete(row.id);
    return true;
  }

  async getFriendsByUser(userId) {
    const rows = await friendships.findAll({
      where: {
        status: STATUS.ACCEPTED,
        [Op.or]: [{ requester_id: userId }, { receiver_id: userId }],
      },
      order: [["id", "DESC"]],
      include: [
        {
          model: users,
          as: "requester",
          attributes: ["id", "username", "avatar_url"]
        },
        {
          model: users,
          as: "receiver",
          attributes: ["id", "username", "avatar_url"]
        }
      ]
    });
    return rows;
  }

  async getIncomingRequestsByUser(userId) {
    const rows = await this.list({receiver_id: userId, status: STATUS.PENDING}, null, [{model: users, as: "requester", attributes: ["id", "username", "avatar_url"]}]);
    return rows;
  }

  async getOutgoingRequestsByUser(userId) {
    const rows = await this.list({requester_id: userId, status: STATUS.PENDING}, null, [{model: users, as: "receiver", attributes: ["id", "username", "avatar_url"]}]);
    return rows;
  }

  //CRUD
  async getFriendships(queryParams) {
    return this.list(queryParams);
  }

  async getFriendshipById(id_friendship) {
    return this.getById(id_friendship);
  }

  async createFriendship(data) {
    return this.create(data);
  }

  async updateFriendship(id_friendship, data, isPartial = false) {
    return this.update(id_friendship, data, isPartial);
  }

  async deleteFriendship(id_friendship) {
    return this.delete(id_friendship);
  }
}

module.exports = new FriendshipsService();