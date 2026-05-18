/*
 * walletsController.js - Controlador para gestión de wallets
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const walletsService = require("../services/walletsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class WalletsController {

  async getWallets(req, res) {
    const wallets = await walletsService.getWallets(req.query);
    return res.status(200).json({
      ok: true,
      data: wallets,
      message: "Wallets successfully recovered"
    });
  }

  async getWalletById(req, res) {
    const id_wallet = req.params.id;
    const wallet = await walletsService.getWalletById(id_wallet);
    return res.status(200).json({
      ok: true,
      data: wallet,
      message: "Wallet recovered correctly"
    });
  }

  async getMyWallet(req, res) {
    const userId = req.user.id;
    const wallet = await walletsService.getWalletByUserId(userId);

    return res.status(200).json({
      ok: true,
      data: wallet,
      message: "Wallet recovered correctly"
    });
  }

  async createWallet(req, res) {
    const data = req.body;
    const walletNew = await walletsService.createWallet(data);
    return res.status(201).json({
      ok: true,
      data: walletNew,
      message: "Wallet created correctly"
    });
  }

  async updateWallet(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await walletsService.updateWallet(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Wallet updated correctly"
    });
  }

  async patchWallet(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await walletsService.updateWallet(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Wallet updated correctly"
    });
  }

  async deleteWallet(req, res) {
    const id_wallet = req.params.id;
    await walletsService.deleteWallet(id_wallet);
    return res.status(204).send();
  }
}

module.exports = new WalletsController();