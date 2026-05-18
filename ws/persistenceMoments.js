/**
 * ws/persistenceMoments.js
 */

const { game_sessions, game_participants, sequelize, wallets } = require("../models/index.js");
const { persistSessionRuntime } = require("./tableManager.js");
const { appendGameLog } = require("./gameLogsRepository.js");
const walletsService = require("../services/walletsService.js");
const { number } = require("joi");
const { bet } = require("./engines/blackjackEngine.js");

async function getCoinsWalletForUser(userId, t) {
  const wallet = await wallets.findOne({
    where: { user_id: Number(userId), currency: "COINS" },
    transaction: t,
  });
  if (!wallet) {
    const err = new Error("Wallet not found");
    err.code = "NOT_FOUND";
    throw err;
  }
  return wallet;
}

/**
 * Intenta extraer userId, bet_amount y win_amount desde un “participant state”.
 */
function extractUserIdAndAmounts(participantState) {
  if (!participantState) return { userId: null, betAmount: null, winAmount: null };

  const userId = participantState.player?.id;
  let betAmount = 0;
  let winAmount = 0;

  // 1. LÓGICA PARA JUEGOS DE CARTAS (BLACKJACK)
  if (Array.isArray(participantState.handsData)) {
    betAmount = participantState.handsData.reduce((sum, handData) => {
      return sum + (Number(handData.bet) || 0);
    }, 0);

    winAmount = participantState.handsData.reduce((sum, handData) => {
      if (handData.win) {
        const w = handData.win;
        if(w < 0) w = 0;
        return sum + Number(w);
      }
      if (handData.result === "push") {
        return sum + Number(handData.bet);
      }
      return sum;
    }, 0);
  } 
  
  // 2. LÓGICA PARA LA RULETA
  else if (Array.isArray(participantState.bets)) {
    betAmount = participantState.bets.reduce((sum, b) => {
      return sum + (Number(b.bet?.amount) || 0);
    }, 0);

    winAmount = participantState.bets.reduce((sum, b) => {
      // Si la apuesta resultó ganadora, devolvemos lo que apostó + el beneficio neto (net)
      if (b.result === "win") {
        return sum + (Number(b.bet?.amount) || 0) + (Number(b.net) || 0);
      }
      return sum;
    }, 0);
  }

  else if(typeof participantState.committedTotal === "number") {
    betAmount = Number(participantState.committedTotal) || 0;
    winAmount = Number(participantState.payoutTotal) || 0;
  }

  return { userId, betAmount, winAmount };
}

/**
 * Obtiene array de participantes desde el estado interno de la mesa.
 */
function getParticipantsInternal(instance) {
  const internal = instance.toInternalState();
  const participants = internal.participants || [];
  return participants;
}

/**
 * START ROUND:
 * - game_sessions.status = 'ACTIVE'
 * - persistSessionRuntime(...) => table_state actualizado
 * - upsert game_participants (bet_amount + player_state snapshot)
 */
async function persistStartRound({ sessionId, engine, instance }) {
  // Transacción para coherencia entre cabecera/tabla_state/participantes
  return sequelize.transaction(async (t) => {
    
    // 1) Cabecera: status = ACTIVE
    await game_sessions.update(
      { status: "ACTIVE" },
      { where: { id: sessionId }, transaction: t }
    );

    // 2) Estado mesa: table_state
    await persistSessionRuntime(sessionId, engine, instance, { transaction: t, persistToMySQL: true });

    // 3) Participantes: upsert por (game_session_id, user_id)
    const participants = getParticipantsInternal(instance);

    // Si no hay participantes, no hacemos nada
    for (const pState of participants) {
      if (!pState) continue;

      const { userId, betAmount } = extractUserIdAndAmounts(pState);
      if (!userId) continue; // no se puede persistir sin user_id

      if (betAmount != null && Number(betAmount) > 0) {
        const wallet = await getCoinsWalletForUser(userId, t);

        await walletsService.applyWalletMovement(
          {
            wallet_id: wallet.id,
            amount: -Number(betAmount),
            type: "BET",
            game_session_id: Number(sessionId),
            description: `Bet placed (session=${sessionId})`,
          },
          { transaction: t }
        );
      }

      await game_participants.bulkCreate(
        [
          {
            game_session_id: sessionId,
            user_id: Number(userId),
            bet_amount: betAmount != null ? betAmount : 0,
            player_state: pState,
          },
        ],
        {
          updateOnDuplicate: ["bet_amount", "player_state"],
          transaction: t,
        }
      );
    }

    await appendGameLog({
      game_session_id: sessionId,
      action: "START_ROUND",
      data: { status: "ACTIVE" },
    });
  });
}

/**
 * FINISH GAME:
 * - game_sessions.status = 'FINISHED'
 * - game_sessions.end_time = now
 * - persistSessionRuntime(...) => table_state final
 * - update/upsert game_participants (win_amount + player_state final)
 */
async function persistFinishGame({ sessionId, engine, instance }) {
  return sequelize.transaction(async (t) => {
    // 1) Cabecera: status FINISHED + end_time
    await game_sessions.update(
      { status: "FINISHED", end_time: new Date() },
      { where: { id: sessionId }, transaction: t }
    );

    // 2) Estado final mesa
    await persistSessionRuntime(sessionId, engine, instance, { transaction: t, persistToMySQL: true });

    // 3) Participantes finales (ganancias + estado)
    const participants = getParticipantsInternal(instance);

    for (const pState of participants) {
      if (!pState) continue;

      const { userId, betAmount, winAmount } = extractUserIdAndAmounts(pState);
      if (!userId) continue;

      if (winAmount != null && Number(winAmount) > 0) {
        const wallet = await getCoinsWalletForUser(userId, t);

        await walletsService.applyWalletMovement(
          {
            wallet_id: wallet.id,
            amount: Number(winAmount),
            type: "WIN",
            game_session_id: Number(sessionId),
            description: `Win payout (session=${sessionId})`,
          },
          { transaction: t }
        );
      }

      // Upsert final: actualiza win_amount y player_state.
      await game_participants.bulkCreate(
        [
          {
            game_session_id: sessionId,
            user_id: Number(userId),
            bet_amount: betAmount != null ? betAmount : 0,
            win_amount: winAmount != null ? winAmount : 0,
            player_state: pState,
          },
        ],
        {
          updateOnDuplicate: ["bet_amount", "win_amount", "player_state"],
          transaction: t,
        }
      );
    }

    await appendGameLog({
      game_session_id: sessionId,
      action: "FINISH_GAME",
      data: { status: "FINISHED" },
    });
  });
}

module.exports = {
  persistStartRound,
  persistFinishGame,
  extractUserIdAndAmounts,
};