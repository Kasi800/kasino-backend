const crypto = require("crypto");
const Card = require("./Card.js");

/**
 * @class Deck
 * @description Representa una baraja de cartas.
 */
class Deck {
    /**
     * Array de las cartas (objetos Card) que contiene la baraja.
     * @type {Card[]}
     * @private
     */
    #cards = [];

    /**
     * Crea una instancia de una baraja.
     * @param {Card[]} [cards=[]] - Un array de objetos Card para generar una baraja.
     */
    constructor(cards = []) {
        if (!Array.isArray(cards)) throw new TypeError("El constructor de Deck requiere un array.");
        if (cards.length > 0 && !cards.every(card => card instanceof Card)) {
            throw new TypeError("Todos los elementos del array deben ser instancias válidas de Card.");
        }

        this.#cards = [...cards];
    }

    /**
     * Baraja las cartas en la baraja usando el algoritmo Fisher-Yates.
     * Garantiza un barajado aleatorio e imparcial.
     */
    shuffle() {
        for (let i = this.#cards.length - 1; i > 0; i--) {
            const j = crypto.randomInt(0, i + 1);
            [this.#cards[i], this.#cards[j]] = [this.#cards[j], this.#cards[i]];
        }
    }

    /**
     * Saca (elimina y devuelve) la carta superior de la baraja.
     * @returns {Card} La carta sacada de la baraja.
     * @throws {Error} Lanza un error si la baraja está vacía.
     */
    draw() {
        if (this.isEmpty) throw new Error("No quedan cartas en el mazo.");
        return this.#cards.pop();
    }

    /**
     * Comprueba si la baraja está vacía.
     * @returns {boolean}
     */
    get isEmpty() { return this.#cards.length === 0; }

    /**
     * Obtiene el número de cartas que quedan en la baraja.
     * @returns {number}
     */
    get length() { return this.#cards.length; }

    /**
     * Devuelve una copia del array de cartas actual.
     * @returns {Card[]} Una copia del array de cartas.
     */
    getCards() {
        return [...this.#cards];
    }

    /**
     * Serializa el mazo a un objeto JSON.
     * @returns {Object}
     */
    toJSON() {
        return {
            cards: this.#cards.map(card => card.toJSON())
        };
    }

    /**
     * Serializa el mazo a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return {
            cards: this.#cards.map(card => card.toInternalState())
        };
    }

    /**
     * Hidrata y devuelve una instancia Deck a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {Deck}
     */
    static fromInternalState(data) {
        if (!data || !Array.isArray(data.cards)) {
            throw new Error("Datos inválidos al hidratar Deck. Se esperaba un array de 'cards'.");
        }

        const hydratedCards = data.cards.map(cardData => Card.fromInternalState(cardData));
        return new Deck(hydratedCards);
    }
}

module.exports = Deck;