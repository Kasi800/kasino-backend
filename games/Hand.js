const Card = require("./Card");

/**
 * @class Hand
 * @description Representa un conjunto de cartas en juego.
 */
class Hand {
    /**
     * Array de cartas que tiene en su mano.
     * @type {Card[]}
     * @private
     */
    #cards = [];

    /**
     * Crea una instancia de una mano.
     * @param {Card[]} [cards=[]] - Un array de objetos Card para generar una mano.
     */
    constructor(cards = []) {
        if (!Array.isArray(cards)) throw new TypeError("El constructor de Hand requiere un array.");
        if (cards.length > 0 && !cards.every(card => card instanceof Card)) {
            throw new TypeError("Todos los elementos del array deben ser instancias válidas de Card.");
        }
        this.#cards = [...cards];
    }

    /**
     * Añade una carta a la mano.
     * @param {Card} card 
     */
    addCard(card) {
        if (!(card instanceof Card)) {
            throw new TypeError("Solo se pueden añadir instancias de Card a la mano.");
        }
        this.#cards.push(card);
    }

    /**
     * Devuelve una copia de las cartas para evitar mutaciones externas.
     * @returns {Card[]}
     */
    get cards() { return [...this.#cards]; }

    /**
     * Vacía las cartas de la mano.
     */
    clear() { this.#cards = []; }

    /**
     * Devuelve si la mano está vacía.
     * @returns {boolean}
     */
    get isEmpty() { return this.#cards.length === 0; }

    /**
     * Devuelve el número de cartas en la mano.
     * @returns {int}
     */
    get length() { return this.#cards.length; }

    /**
     * Serializa la mano base a un objeto JSON.
     * @returns {Object}
     */
    toJSON() {
        return {
            cards: this.#cards.map(card => card.toJSON())
        };
    }

    /**
     * Serializa la mano base a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return {
            cards: this.#cards.map(card => card.toInternalState())
        };
    }

    /**
     * Hidrata una instancia base de Hand a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {Hand}
     */
    static fromInternalState(data) {
        if (!data || !Array.isArray(data.cards)) {
            throw new Error("Datos inválidos al hidratar Hand. Se esperaba un array 'cards'.");
        }

        const hydratedCards = data.cards.map(c => Card.fromInternalState(c));
        return new Hand(hydratedCards);
    }
}

module.exports = Hand;