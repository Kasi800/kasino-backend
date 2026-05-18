/**
 * engineRegistry.js - Resuelve el motor en función del juego
 */
const blackjackEngine = require("./engines/blackjackEngine");
const rouletteEngine = require("./engines/rouletteEngine");
const texasHoldemEngine = require("./engines/texasHoldemEngine");

function getEngine(gameRow) {
  const name = String(gameRow.name || "").toLowerCase();

  if (name.includes("blackjack")) return blackjackEngine;
  if (name.includes("ruleta") || name.includes("roulette")) return rouletteEngine;
  if (name.includes("poker") || name.includes("texas") || name.includes("holdem")) return texasHoldemEngine;
  return null;
}

module.exports = { getEngine };