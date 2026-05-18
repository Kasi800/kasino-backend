/*
 * dailyRewardsController.js - Controlador para recompensas diarias
 * Maneja las solicitudes HTTP y delega lógica al servicio
 */
const dailyRewardsService = require("../services/dailyRewardsService");

// ============================================================
// CLASE CONTROLADORA
// ============================================================
class DailyRewardsController {

  async getMyDailyReward(req, res) {
    const result = await dailyRewardsService.getDailyRewardByUser(req.user.id);
    return res.status(200).json({ 
      ok: true, 
      data: result, 
      message: "My daily reward recovered correctly" 
    });
  }

  async claimDailyReward(req, res) {
    const result = await dailyRewardsService.claimDailyReward(req.user.id);
    return res.status(200).json({ 
      ok: true, 
      data: result, 
      message: "Daily reward claimed" 
    });
  }

  async getDailyRewards(req, res) {
    const result = await dailyRewardsService.getDailyRewards(req.query);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Daily rewards successfully recovered"
    });
  }

  async getDailyRewardById(req, res) {
    const id = req.params.id;
    const result = await dailyRewardsService.getDailyRewardById(id);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Daily reward recovered correctly"
    });
  }

  async getDailyRewardByUser(req, res) {
    const result = await dailyRewardsService.getDailyRewardByUser(req.params.user_id);
    return res.status(200).json({
      ok: true,
      data: result,
      message: "Daily reward recovered correctly"
    });
  }

  async createDailyReward(req, res) {
    const data = req.body;
    const result = await dailyRewardsService.createDailyReward(data);
    return res.status(201).json({
      ok: true,
      data: result,
      message: "Daily reward created correctly"
    });
  }

  async updateDailyReward(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await dailyRewardsService.updateDailyReward(id, data);
    return res.json({
      ok: true,
      data: rows,
      message: "Daily reward updated correctly"
    });
  }

  async patchDailyReward(req, res) {
    const id = req.params.id;
    const data = req.body;
    const rows = await dailyRewardsService.updateDailyReward(id, data, true);
    return res.json({
      ok: true,
      data: rows,
      message: "Daily reward updated correctly"
    });
  }

  async deleteDailyReward(req, res) {
    const id = req.params.id;
    await dailyRewardsService.deleteDailyReward(id);
    return res.status(204).send();
  }
}

module.exports = new DailyRewardsController();