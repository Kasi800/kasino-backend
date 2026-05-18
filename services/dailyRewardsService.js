/**
 * @file dailyRewardsService.js
 * @description Servicio para gestión de recompensas diarias.
 */
const { daily_rewards, users, sequelize } = require("../models/index.js");
const BaseCrudService = require("./baseCrudService");
const dailyRewardsQueryValidator = require("../validators/dailyRewardsQueryValidator.js");
const { 
  dailyRewardsSchemaFull,
  dailyRewardsSchemaPartial 
} = require("../validators/dailyRewardsBodyValidator.js");
const ApiError = require("../utils/ApiError.js");
const walletsService = require("./walletsService.js");

// ============================================================
// CLASE DE SERVICIO
// ============================================================
class DailyRewardsService extends BaseCrudService {
  constructor() {
    super({
      model: daily_rewards,
      entityName: "daily_rewards",
      queryValidator: dailyRewardsQueryValidator,
      schemaFull: dailyRewardsSchemaFull,
      schemaPartial: dailyRewardsSchemaPartial,
      idField: "id",
    });
  }

  async beforeCreate(value) {
    const user = await users.findByPk(value.user_id);
    if (!user) throw new ApiError("User not found", 404);

    const exists = await this.getDailyRewardByUser(value.user_id);
    if (exists) throw new ApiError("Daily reward alredy exits", 404);
  }

  async beforeUpdate(id, value, isPartial) {
    if(value.user_id) {
      const user = await users.findByPk(value.user_id);
      if (!user) throw new ApiError("User not found", 404);
    }
  }

  async getDailyRewardByUser(userId) {
    return this.getOneBy({ user_id: userId });
  }

  async claimDailyReward(userId) {
    const now = new Date();

    // Helpers
    const dayKeyUTC = (d) => `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    const addDaysUTC = (d, days) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days));

    return sequelize.transaction(async (t) => {
      const user = await users.findByPk(userId, { transaction: t });
      if (!user) throw new ApiError("User not found", 404);

      let row = await daily_rewards.findOne({ where: { user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });

      if (!row) {
        row = await daily_rewards.create(
          { user_id: userId, streak_count: 1 },
          { transaction: t }
        );
      } else {
        const lastClaim = new Date(row.updatedAt);

        const today = dayKeyUTC(now);
        const lastDay = dayKeyUTC(lastClaim);

        if (today === lastDay) {
          throw new ApiError("Daily reward already claimed today", 409);
        }

        const yesterday = dayKeyUTC(addDaysUTC(now, -1));
        const nextStreak = (lastDay === yesterday) ? Number(row.streak_count || 1) + 1 : 1;

        await row.update({ streak_count: nextStreak }, { transaction: t });
      }

      const streak = Number(row.streak_count || 1);
      const BASE_BONUS = 10;
      const GROWTH = 1.25;
      const bonusAmount = Number((BASE_BONUS * Math.pow(GROWTH, Math.max(0, streak - 1))).toFixed(2));

      const wallet = await walletsService.getWalletByUserId(userId, { currency: "COINS" });
      
      if (!wallet) throw new ApiError("Wallet not found", 404);
      const walletData = wallet.rows[0].dataValues;

      await walletsService.applyWalletMovement(
        {
          wallet_id: walletData.id,
          amount: bonusAmount,
          type: "BONUS",
          description: `Daily reward claimed (streak=${streak})`
        },
        { transaction: t }
      );

      return {
        daily_reward: row,
        bonus: bonusAmount,
        streak_count: streak,
      };
    });
  }

  async getDailyRewards(queryParams) {
    return this.list(queryParams);
  }

  async getDailyRewardById(id_reward) {
    return this.getById(id_reward);
  }

  async createDailyReward(data) {
    return this.create(data);
  }

  async updateDailyReward(id_reward, data, isPartial = false) {
    return this.update(id_reward, data, isPartial);
  }

  async deleteDailyReward(id_reward) {
    return this.delete(id_reward);
  }
}

module.exports = new DailyRewardsService();