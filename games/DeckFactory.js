const Deck = require("./Deck");
const Card = require("./Card");

function deepFreeze(obj) {
    Object.keys(obj).forEach(prop => {
        if (typeof obj[prop] === 'object' && obj[prop] !== null) {
            deepFreeze(obj[prop]);
        }
    });
    return Object.freeze(obj);
}

const DECKS_CONFIG = deepFreeze({
    FRENCH: {
        suits: ["♠", "♥", "♦", "♣"],
        values: ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]
    },
    SPANISH: {
        suits: ["Oros", "Copas", "Espadas", "Bastos"],
        values: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Sota", "Caballo", "Rey"]
    }
});

/**
 * @class DeckFactory
 * @description Responsable de construir mazos válidos según el tipo de juego.
 */
class DeckFactory {
    /**
     * Crea un mazo dinámicamente basado en el tipo de configuración.
     * @param {string} type - Clave del tipo de mazo (ej: 'FRENCH', 'SPANISH').
     * @returns {Deck}
     */
    static createDeck(type = 'FRENCH') {
        const config = DECKS_CONFIG[type];
        if (!config) {
            throw new Error(`Tipo de baraja no soportado: ${type}`);
        }
        return this.#buildDeck(config.values, config.suits);
    }

    /**
     * Motor interno de ensamblaje.
     * @private
     */
    static #buildDeck(values, suits) {
        const cards = [];
        for (const suit of suits) {
            for (const value of values) {
                cards.push(new Card(value, suit));
            }
        }
        return new Deck(cards);
    }
}

module.exports = DeckFactory;