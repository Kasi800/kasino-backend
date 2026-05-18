/**
 * @class Card
 * @description Representa una carta de juego.
 */
class Card {
    /**
     * El valor de la carta (ej: "A", "2", "K").
     * @type {string}
     * @private
     */
    #value;

    /**
     * El palo de la carta (ej: "♠", "♥").
     * @type {string}
     * @private
     */
    #suit;

    /**
     * Crea una instancia de una Carta.
     * @param {string} value - El valor de la carta (ej: "A", "2", "10", "K").
     * @param {string} suit - El palo de la carta (ej: "♠", "♥", "♦", "♣").
     */
    constructor(value, suit) {
        if (!value || typeof value !== "string") {
            throw new Error("Una carta debe tener un valor válido definido.");
        }
        if (!suit || typeof suit !== "string") {
            throw new Error("Una carta debe tener un palo definido.");
        }

        this.#value = value;
        this.#suit = suit;

        Object.freeze(this);
    }

    /**
     * Obtiene el valor de la carta.
     * @returns {string} (ej: "A", "2", "K")
     */
    get value() { return this.#value; }

    /**
     * Obtiene el palo de la carta.
     * @returns {string} (ej: "♠", "♥")
     */
    get suit() { return this.#suit; }

    /**
     * Devuelve una representación de string de la carta.
     * @returns {string} (ej: "K♠")
     */
    toString() {
        return `${this.value}${this.suit}`;
    }

    /**
     * Compara esta carta con otra carta.
     * @param {Card} otherCard - La otra carta a comparar.
     * @returns {boolean} True si las cartas son iguales, false en caso contrario.
     */
    equals(otherCard) {
        if (!(otherCard instanceof Card)) return false;
        return this.value === otherCard.value && this.suit === otherCard.suit;
    }

    /**
     * Serializa la carta a un objeto JSON.
     * @returns {Object}
     */
    toJSON() {
        return {
            value: this.value,
            suit: this.suit
        };
    }

    /**
     * Serializa la carta a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return this.toJSON();
    }

    /**
     * Hidrata y devuelve una instancia Card a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {Card}
     */
    static fromInternalState(data) {
        if (!data || typeof data.value !== "string" || typeof data.suit !== "string") {
            throw new Error("Datos inválidos al hidratar Card. Se esperaban 'value' y 'suit'.");
        }
        return new Card(data.value, data.suit);
    }
}

module.exports = Card;