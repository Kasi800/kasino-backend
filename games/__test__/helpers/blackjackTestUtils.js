/**
 * @file blackjackTestUtils.js
 * @description Utilidades de test para el motor de Blackjack.
 * Incluye constructores deterministas (Shoe controlado) y builders para Player/Participant/Table.
 */

/* Dependencias del dominio */
const Card = require("../../Card");
const Shoe = require("../../Shoe");
const Player = require("../../Player");
const BlackjackParticipant = require("../../BlackjackParticipant");
const BlackjackRules = require("../../BlackjackRules");
const BlackjackTable = require("../../BlackjackTable");

/**
 * Crea una instancia de {@link Shoe} determinista a partir de una secuencia de cartas.
 *
 * @remarks
 * {@link Shoe#draw} usa `pop()` sobre su array interno de cartas, por lo que la última carta del array
 * es la primera que se roba. Para que el “reparto” sea predecible, este helper invierte el orden.
 *
 * @param {Array<{value: string, suit: string}>} cardsInDrawOrder - Cartas en el orden exacto en que deben robarse.
 * @param {Object} [options]
 * @param {number} [options.numberOfDecks=1] - Metadato de barajas.
 * @param {string} [options.deckType="FRENCH"] - Tipo de baraja.
 * @returns {Shoe} Shoe listo para robar cartas en el orden indicado.
 */
function makeDeterministicShoe(cardsInDrawOrder, { numberOfDecks = 1, deckType = "FRENCH" } = {}) {
  // El Shoe se hidrata desde estado interno, que requiere objetos {value, suit}. [6](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/Shoe.js?web=1)[7](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/Card.js?web=1)
  const internalCards = [...cardsInDrawOrder]
    .reverse()
    .map(c => ({ value: c.value, suit: c.suit }));

  return Shoe.fromInternalState({
    numberOfDecks,
    deckType,
    cards: internalCards
  });
}

/**
 * Crea un {@link Player} con saldo inicial.
 *
 * @param {number} id - Identificador del jugador.
 * @param {string} username - Nombre de usuario.
 * @param {number} initialBalance - Saldo inicial.
 * @returns {Player}
 */
function makePlayer(id, username, initialBalance) {
  return new Player(id, username, initialBalance);
}

/**
 * Crea un {@link BlackjackParticipant} a partir de un {@link Player}.
 *
 * @param {Player} player - Instancia de jugador.
 * @returns {BlackjackParticipant}
 */
function makeParticipant(player) {
  return new BlackjackParticipant(player);
}

/**
 * Crea una mesa {@link BlackjackTable} lista para test con reglas opcionales y shoe opcional.
 *
 * @param {Object} params
 * @param {Shoe} [params.shoe] - Shoe determinista.
 * @param {Object} [params.rulesConfig] - Configuración de reglas (p.e. allowSurrender, maxSplits, etc.).
 * @param {number} [params.sessionId=1]
 * @param {number} [params.gameId=1]
 * @param {number} [params.minBet=1]
 * @param {number} [params.maxBet=500]
 * @param {number} [params.maxSeats=5]
 * @returns {BlackjackTable}
 */
function makeTable({
  shoe,
  rulesConfig = {},
  sessionId = 1,
  gameId = 1,
  minBet = 1,
  maxBet = 500,
  maxSeats = 5
} = {}) {
  // BlackjackTable construye sus reglas desde rulesConfig si no se pasa rules explícito. [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)[5](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackRules.js?web=1)
  const rules = new BlackjackRules(rulesConfig);

  return new BlackjackTable({
    sessionId,
    gameId,
    minBet,
    maxBet,
    maxSeats,
    rules,
    shoe
  });
}

/**
 * Atajo para crear cartas (value/suit).
 *
 * @param {string} value - Valor (p.e. "A", "10", "K").
 * @param {string} suit - Palo (p.e. "♠", "♥", "♦", "♣").
 * @returns {{value: string, suit: string}}
 */
function C(value, suit) {
  return { value, suit };
}

module.exports = {
  makeDeterministicShoe,
  makePlayer,
  makeParticipant,
  makeTable,
  C
};