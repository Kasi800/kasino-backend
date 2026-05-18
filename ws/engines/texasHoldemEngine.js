// backend/engines/texasHoldemEngine.js
const TexasHoldemTable = require("../../games/TexasHoldemTable");
const Player = require("../../games/Player");
const TexasHoldemParticipant = require("../../games/TexasHoldemParticipant");
const { wallets } = require("../../models");

function createNew({ sessionId, gameId, minBet, maxBet, rulesConfig }) {
  return new TexasHoldemTable({ sessionId, gameId, minBet, maxBet, rulesConfig });
}

function fromInternalState(state) {
  return TexasHoldemTable.fromInternalState(state);
}

function toInternalState(instance) { return instance.toInternalState(); }

/**
 * getState admite opciones para serialización “por espectador”.
 * Si el caller no pasa opciones, devuelve estado genérico (útil para logs).
 */
function getState(instance, options = {}) {
  return instance.toJSON(options);
}

function pullEvents(instance) { return instance.pullEvents(); }

async function createParticipant({ userId, username }) {
  const idNum = Number(userId);
  const wallet = await wallets.findOne({ where: { user_id: idNum, currency: "COINS" } });
  if (!wallet) {
    const err = new Error("balance requerido");
    err.code = "VALIDATION";
    throw err;
  }
  const player = new Player(idNum, String(username), Number(wallet.balance));
  return new TexasHoldemParticipant(player);
}

function seat(instance, participant, seatIndex) {
  instance.addParticipant(participant, seatIndex);
}

function bet(instance, { seatIndex, amount }) {
  instance.placeBet(seatIndex, amount);
}

function start(instance) {
  if (instance.status === "FINISHED") {
    instance.startNewRound();
    return;
  }
  instance.startRound();
}

function applyAction(instance, payload) {
  instance.executePlayerAction(payload?.seatIndex, payload?.action);
}

module.exports = {
  createNew,
  fromInternalState,
  toInternalState,
  getState,
  pullEvents,
  createParticipant,
  seat,
  bet,
  start,
  applyAction,
};