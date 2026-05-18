// backend/engines/rouletteEngine.js
const RouletteTable = require("../../games/RouletteTable");
const Player = require("../../games/Player");
const RouletteParticipant = require("../../games/RouletteParticipant");
const { wallets } = require("../../models");

function createNew({ sessionId, gameId, minBet, maxBet, rulesConfig }) {
  return new RouletteTable({ sessionId, gameId, minBet, maxBet, maxSeats: 1, rulesConfig });
}

function fromInternalState(state) {
  return RouletteTable.fromInternalState(state);
}

function toInternalState(instance) {
  return instance.toInternalState();
}

function getState(instance) {
  return instance.toJSON();
}

function pullEvents(instance) {
  return instance.pullEvents();
}

async function createParticipant({ userId, username }) {
  const idNum = Number(userId);
  const wallet = await wallets.findOne({ where: { user_id: idNum, currency: "COINS" } });
  if (!wallet) {
    const err = new Error("balance requerido");
    err.code = "VALIDATION";
    throw err;
  }
  const player = new Player(idNum, String(username), Number(wallet.balance));
  return new RouletteParticipant(player);
}

function seat(instance, participant, seatIndex) {
  instance.addParticipant(participant, seatIndex);
}

function bet(instance, payload) {
  const seatIndex = payload?.seatIndex;
  if (typeof seatIndex !== "number") {
    const err = new Error("payload inválido para ruleta: seatIndex requerido");
    err.code = "VALIDATION";
    throw err;
  }

  if (payload.bet) {
    instance.placeBet(seatIndex, payload.bet);
    return;
  }
  if (Array.isArray(payload.bets)) {
    for (const b of payload.bets) instance.placeBet(seatIndex, b);
    return;
  }

  const err = new Error("payload inválido para ruleta: { seatIndex, bet } o { seatIndex, bets: [] }");
  err.code = "VALIDATION";
  throw err;
}

function start(instance) {
  instance.startRound();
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
  start
};