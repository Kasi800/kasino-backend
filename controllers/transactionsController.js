/*
 * transactionsController.js - Controlador para transacciones
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const transactionsService = require("../services/transactionsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class TransactionsController {

  async getTransactions(req, res) {
    const result = await transactionsService.getTransactions(req.query);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Transactions successfully recovered"
    });
  }

  async getTransactionById(req, res) {
    const id = req.params.id;
    const result = await transactionsService.getTransactionById(id);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Transaction recovered correctly"
    });
  }

  async getMyTransactions(req, res) {
    const userId = req.user.id;
    const result = await transactionsService.getTransactionsByUserWallet(
      userId,
      req.query
    );

    return res.status(200).json({
      ok: true,
      data: result,
      message: "Transactions recovered correctly"
    });
  }

  async createTransaction(req, res) {
    const data = req.body;
    const result = await transactionsService.createTransaction(data);
    return res.status(201).json({
      ok: true,
      data: result,
      message: "Transaction created correctly"
    });
  }

  async updateTransaction(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await transactionsService.updateTransaction(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Transaction updated correctly"
    });
  }

  async patchTransaction(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await transactionsService.updateTransaction(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Transaction updated correctly"
    });
  }

  async deleteTransaction(req, res) {
    const id = req.params.id;
    await transactionsService.deleteTransaction(id);
    return res.status(204).send();
  }
}

module.exports = new TransactionsController();