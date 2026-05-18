const Card = require("./Card");
const DeckFactory = require("./DeckFactory");
const crypto = require("crypto");

/**
 * @class Shoe
 * @description Representa el dispensador de cartas de la mesa.
 * Maneja múltiples barajas, la mezcla y la extracción de cartas.
 */
class Shoe {
    /**
     * Array que contiene las cartas restantes en el zapato.
     * @type {Array<Card>}
     * @private
     */
    #cards = [];

    /**
     * Número de barajas (decks) originales con las que se creó el zapato.
     * @type {number}
     * @private
     */
    #numberOfDecks;

    /**
     * Tipo de baraja utilizada (ej. 'FRENCH', 'SPANISH').
     * @type {string}
     * @private
     */
    #deckType;

    /**
     * Crea un shoe de cartas vacío o con una configuración base.
     * @param {number} numberOfDecks - Cantidad de barajas que usará.
     * @param {string} deckType - Tipo de baraja a utilizar.
     */
    constructor(numberOfDecks = 1, deckType = 'FRENCH') {
        if (numberOfDecks < 1 || !Number.isInteger(numberOfDecks)) {
            throw new Error("El número de barajas debe ser un entero positivo.");
        }
        this.#numberOfDecks = numberOfDecks;
        this.#deckType = deckType;
    }

    // ==========================================
    // GETTERS
    // ==========================================

    /** @returns {number} Cantidad de cartas restantes en el shoe. */
    get remainingCards() { return this.#cards.length; }

    /** @returns {number} Cantidad de barajas configuradas. */
    get numberOfDecks() { return this.#numberOfDecks; }

    /** @returns {string} Tipo de baraja utilizada. */
    get deckType() { return this.#deckType; }

    /** @returns {Array<Card>} Una copia del array de cartas. */
    get cards() { return [...this.#cards]; }

    // ==========================================
    // INICIALIZACIÓN Y LÓGICA DE NEGOCIO
    // ==========================================

    /**
     * Factory Method: Crea un shoe lleno con las barajas especificadas y lo mezcla.
     * @param {number} type - Tipo de baraja (ej: 'FRENCH', 'SPANISH')..
     * @param {number} decks - Número de barajas.
     * @returns {Shoe} Instancia del shoe listo para jugar.
     */
    static createFullShoe(type = 'FRENCH', decks = 6) {
        const shoe = new Shoe(decks, type);

        // Llenar el shoe iterando por cada baraja
        for (let i = 0; i < decks; i++) {
            const deck = DeckFactory.createDeck(type);
            shoe.#cards.push(...deck.getCards());
        }

        return shoe;
    }

    /**
     * Mezcla las cartas actuales usando el algoritmo Fisher-Yates.
     * Garantiza una permutación aleatoria imparcial.
     */
    shuffle() {
        for (let i = this.#cards.length - 1; i > 0; i--) {
            const j = crypto.randomInt(0, i + 1);
            [this.#cards[i], this.#cards[j]] = [this.#cards[j], this.#cards[i]];
        }
    }

    /**
     * Extrae y devuelve la carta superior del shoe.
     * @returns {Card} La carta extraída.
     */
    draw() {
        if (this.#cards.length === 0) {
            throw new Error("El shoe está vacío. Se requiere barajar un nuevo shoe (Reshuffle).");
        }
        return this.#cards.pop();
    }

    // ==========================================
    // PERSISTENCIA PARA API REST / REDIS
    // ==========================================

    /**
     * Serializa el shoe a formato JSON.
     * @returns {Object}
     */
    toJSON() {
        return {
            numberOfDecks: this.#numberOfDecks,
            deckType: this.deckType,
            remainingCards: this.remainingCards
        };
    }

    /**
     * Serializa el shoe a formato JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return {
            numberOfDecks: this.#numberOfDecks,
            deckType: this.deckType,
            cards: this.#cards.map(card => card.toInternalState())
        };
    }

    /**
     * Hidrata una instancia de Shoe a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {Shoe}
     */
    static fromInternalState(data) {
        if (!data || !Array.isArray(data.cards) || !data.numberOfDecks) {
            throw new Error("Datos inválidos para hidratar Shoe.");
        }

        const shoe = new Shoe(Number(data.numberOfDecks), data.deckType);
        
        // Recreamos el array de cartas instanciando la clase Card
        shoe.#cards = data.cards.map(cardData => Card.fromInternalState(cardData));

        return shoe;
    }
}

module.exports = Shoe;