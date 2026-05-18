/**
 * engines/blackjackEngine.js
 * Adapter para BlackjackTable con primitivas WS: createParticipant/seat/bet/start
 *
 * Nota: ajuste rutas según su estructura real del proyecto.
 */
const BlackjackTable = require("../../games/BlackjackTable"); // ya existe en su adapter actual
const Player = require("../../games/Player");                 // Player existe y valida id/username/balance
const BlackjackParticipant = require("../../games/BlackjackParticipant"); // requiere instancia de Player
const { wallets, game_participants } = require("../../models");

/* ---------------------------
 * Lifecycle / Persistencia
 * --------------------------- */

function createNew({ sessionId, gameId, minBet, maxBet, rulesConfig }) {
  return new BlackjackTable({ sessionId, gameId, minBet, maxBet, rulesConfig });
}

function fromInternalState(state) {
  return BlackjackTable.fromInternalState(state);
}

function toInternalState(instance) {
  return instance.toInternalState();
}

function getState(instance) {
  return instance.toJSON();
}

function pullEvents(instance) {
  // GameTable.pullEvents existe y vacía eventos acumulados.
  return instance.pullEvents();
}

/* ---------------------------
 * WS Primitives (desacopladas)
 * --------------------------- 
 */

/**
 * Construye un participante de Blackjack a partir de un usuario.
 *
 * - Player(id, username, initialBalance) valida id/username y balance no negativo.
 * - BlackjackParticipant(player) exige que player sea instancia de Player.
 *
 * @param {Object} params
 * @param {number|string} params.userId
 * @param {string} params.username
 * @param {number} [params.balance] - Si no se pasa, se intentará leer de wallets.balance si el modelo está disponible.
 * @returns {Promise<BlackjackParticipant>}
 */
async function createParticipant({ userId, username, isHost = false }) {
  const idNum = Number(userId);

  const wallet = await wallets.findOne({ where: { user_id: idNum, currency: "COINS" } });

  if (!wallet) {
    const err = new Error("balance requerido");
    err.code = "VALIDATION";
    throw err;
  }
  let resolvedBalance = Number(wallet.balance);

  const player = new Player(idNum, String(username), Number(resolvedBalance));
  return new BlackjackParticipant(player, isHost);
}

/**
 * Sienta a un participante en un asiento.
 * Internamente delega en GameTable.addParticipant(participant, seatIndex).
 */
function seat(instance, participant, seatIndex) {
  if (typeof instance.addParticipant !== "function") {
    const err = new Error("La instancia no soporta addParticipant");
    err.code = "CONFLICT";
    throw err;
  }

  instance.addParticipant(participant, seatIndex);
}

/**
 * Coloca apuesta inicial.
 * En BlackjackTable existe placeBet(seatIndex, amount).
 */
function bet(instance, { seatIndex, amount }) {
  if (typeof instance.placeBet !== "function") {
    const err = new Error("La instancia no soporta placeBet");
    err.code = "CONFLICT";
    throw err;
  }
  instance.placeBet(seatIndex, amount);
}

/**
 * Inicia la ronda.
 * En BlackjackTable existe startRound().
 */
function start(instance) {
  if (typeof instance.startRound !== "function") {
    const err = new Error("La instancia no soporta startRound");
    err.code = "CONFLICT";
    throw err;
  }
  instance.startRound();
}

/**
 * Acción de juego (turno).
 * Su adapter actual aplica executePlayerAction(seatIndex, action).
 * Payload mínimo: { seatIndex:number, action:string }
 */
function applyAction(instance, payload) {
  const seatIndex = payload?.seatIndex;
  const action = payload?.action;

  if (typeof seatIndex !== "number" || typeof action !== "string") {
    const err = new Error("payload inválido para blackjack: { seatIndex:number, action:string }");
    err.code = "VALIDATION";
    throw err;
  }

  if (typeof instance.executePlayerAction !== "function") {
    const err = new Error("La instancia no soporta executePlayerAction");
    err.code = "CONFLICT";
    throw err;
  }

  instance.executePlayerAction(seatIndex, action);
}

module.exports = {
  // lifecycle/persistencia
  createNew,
  fromInternalState,
  toInternalState,
  getState,
  pullEvents,
  // ws primitives
  createParticipant,
  seat,
  bet,
  start,
  // gameplay
  applyAction,
};