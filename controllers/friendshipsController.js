/*
 * friendshipsController.js - Controlador para amistades
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const friendshipsService = require("../services/friendshipsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class FriendshipsController {

  async getFriendships(req, res) {
    const result = await friendshipsService.getFriendships(req.query);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Friendships successfully recovered"
    });
  }

  async getFriendshipById(req, res) {
    const id = req.params.id;
    const result = await friendshipsService.getFriendshipById(id);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Friendship recovered correctly"
    });
  }

  async createFriendship(req, res) {
    const data = req.body;
    const result = await friendshipsService.createFriendship(data);
    return res.status(201).json({
      ok: true,
      data: result,
      message: "Friendship created correctly"
    });
  }

  async updateFriendship(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await friendshipsService.updateFriendship(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Friendship updated correctly"
    });
  }

  async patchFriendship(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await friendshipsService.updateFriendship(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Friendship updated correctly"
    });
  }

  async deleteFriendship(req, res) {
    const id = req.params.id;
    await friendshipsService.deleteFriendship(id);
    return res.status(204).send();
  }


  async requestFriendship(req, res) {
    const requesterId = req.user.id;
    const { receiver_id } = req.body;
    const result = await friendshipsService.requestFriendship(requesterId, receiver_id);
    return res.status(201).json({ ok: true, data: result, message: "Friend request sent" });
  }

  async acceptFriendship(req, res) {
    const result = await friendshipsService.acceptRequest(req.params.id, req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "Friend request accepted" });
  }

  async declineFriendship(req, res) {
    const result = await friendshipsService.declineRequest(req.params.id, req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "Friend request declined" });
  }

  async removeFriend(req, res) {
    await friendshipsService.removeFriend(req.user.id, req.params.otherUserId);
    return res.status(204).send();
  }

  async getFriendsByUser(req, res) {
    const result = await friendshipsService.getFriendsByUser(req.params.user_id);
    return res.status(200).json({ ok: true, data: result, message: "User friends recovered" });
  }

  async getIncomingRequestsByUser(req, res) {
    const result = await friendshipsService.getIncomingRequestsByUser(req.params.user_id);
    return res.status(200).json({ ok: true, data: result, message: "User incoming requests recovered" });
  }

  async getOutgoingRequestsByUser(req, res) {
    const result = await friendshipsService.getOutgoingRequestsByUser(req.params.user_id);
    return res.status(200).json({ ok: true, data: result, message: "User outgoing requests recovered" });
  }

  async getMyIncomingRequests(req, res) {
    const result = await friendshipsService.getIncomingRequestsByUser(req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "User incoming requests recovered" });
  }

  async getMyOutgoingRequests(req, res) {
    const result = await friendshipsService.getOutgoingRequestsByUser(req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "User outgoing requests recovered" });
  }

  async getMyFriends(req, res) {
    const result = await friendshipsService.getFriendsByUser(req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "Friends recovered" });
  }

  async getMyIncomingRequests(req, res) {
    const result = await friendshipsService.getIncomingRequestsByUser(req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "Incoming requests recovered" });
  }

  async getMyOutgoingRequests(req, res) {
    const result = await friendshipsService.getOutgoingRequestsByUser(req.user.id);
    return res.status(200).json({ ok: true, data: result, message: "Outgoing requests recovered" });
  }
}

module.exports = new FriendshipsController();