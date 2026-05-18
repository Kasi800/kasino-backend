// backend/games/TexasHoldemHand.js
const Hand = require("./Hand");
const Card = require("./Card");

/**
 * @class TexasHoldemHand
 * @extends Hand
 * @description Mano privada (hole cards) de Hold'em con soporte de ocultación en toJSON.
 */
class TexasHoldemHand extends Hand {
  /**
   * Serializa la mano, pudiendo ocultar todas las cartas.
   * @param {Object} [options]
   * @param {boolean} [options.hideCards=false]
   */
  toJSON({ hideCards = false } = {}) {
    if (hideCards) {
      return {
        cards: this.cards.map(() => ({ value: "HIDDEN", suit: "HIDDEN", isHidden: true }))
      };
    }
    return super.toJSON();
  }

  toInternalState() {
    return super.toInternalState();
  }

  static fromInternalState(data) {
    if (!data || !Array.isArray(data.cards)) {
      throw new Error("Datos inválidos para hidratar TexasHoldemHand.");
    }
    const hydratedCards = data.cards.map(c => Card.fromInternalState(c));
    return new TexasHoldemHand(hydratedCards);
  }
}

module.exports = TexasHoldemHand;