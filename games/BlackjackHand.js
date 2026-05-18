const BlackjackRules = require("./BlackjackRules");
const Card = require("./Card");
const Hand = require("./Hand");

/**
 * @class BlackjackHand
 * @extends Hand
 * @description Mano específica para Blackjack con lógica de puntuación.
 */
class BlackjackHand extends Hand {
    /**
     * Indica si la mano está plantada.
     * @type {boolean}
     * @private
     */
    #isStanding = false;

    /**
     * Indica si la mano está rendida.
     * @type {boolean}
     * @private
     */
    #isSurrendered = false;

    /**
     * Indica si la mano se puede dividir.
     * @type {boolean}
     * @private
     */
    #canSplit = false;

    /**
     * Indica si la mano se puede doblar.
     * @type {boolean}
     * @private
     */
    #canDouble = false;

    /**
     * Indica si la mano se puede rendir.
     * @type {boolean}
     * @private
     */
    #canSurrender = false;

    /**
     * Evaluación de la mano actual completa.
     * @type {{ total: number, isSoft: boolean, isBust: boolean, isBlackjack: boolean }}
     * @private
     */
    #evaluation = { total: 0, isSoft: false, isBust: false, isBlackjack: false };

    /**
     * Crea una instancia de una mano de blackjack.
     * @param {Card[]} [cards=[]] - Un array de objetos Card para generar una mano.
     */
    constructor(cards = []) {
        super(cards);
    }

    /**
     * Actualiza la evaluación de la mano.
     * @param {BlackjackRules} rules - Instancia de las reglas de Blackjack para evaluar la mano.
     * @param {Card[]} [cards=this.cards] - Cartas a evaluar, por defecto las cartas actuales de la mano.
     * @param {Object} [context={ handsCount: 1, isFromSplit: false }] - Contexto para la evaluación.
     */
    updateEvaluation(rules, {cards = this.cards, context = { handsCount: 1, isFromSplit: false }} = {}) {
        this.#evaluation = rules.evaluateCards(cards);
        this.#canSplit = rules.canSplit(cards, context.handsCount);
        this.#canDouble = rules.canDouble(cards, context.isFromSplit);
        this.#canSurrender = rules.canSurrender(cards);
    }

    /**
     * Devuelve la puntuación de la mano.
     * @returns {number}
     */
    get score() { return this.#evaluation.total; }

    /**
     * Devuelve si la mano es "Suave" (soft).
     * @returns {boolean}
     */
    get isSoft() { return this.#evaluation.isSoft; }

    /**
     * Devuelve si la mano se ha pasado (busted).
     * @returns {boolean}
     */
    get isBust() { return this.#evaluation.isBust;}

    /**
     * Devuelve si la mano es Blackjack.
     * @returns {boolean}
     */
    get isBlackjack() { return  this.#evaluation.isBlackjack; }

    /**
     * Devuelve si la mano está rendida.
     * @returns {boolean}
     */
    get isSurrendered() { return this.#isSurrendered; }

    /**
     * Devuelve si la mano ha finalizado.
     * @returns {boolean}
     */
    get isFinished() { return this.isBust || this.#isStanding || this.#isSurrendered || this.isBlackjack; }

    /**
     * Devuelve si la mano se puede dividir.
     * @returns {boolean}
     */
    get canSplit() { return this.#canSplit; }

    /**
     * Devuelve si se puede doblar la apuesta en esta mano.
     * @returns {boolean}
     */
    get canDouble() { return this.#canDouble; }

    /**
     * Devuelve si la mano se puede rendir.
     * @returns {boolean}
     */
    get canSurrender() { return this.#canSurrender; }

    /**
     * Marca la mano como plantada.
     */
    stand() {
        if (this.isFinished) throw new Error("No puedes plantarte, la partida ha finalizado.");
        this.#isStanding = true;
    }

    /**
     * Marca la mano como rendida.
     */
    surrender() {
        if (!this.canSurrender) throw new Error("No tienes permitido rendirte.");
        this.#isSurrendered = true;
    }

    /**
     * Serializa la mano a un objeto JSON.
     * @param {boolean} [options.hideHoleCard=false] - Si es true, oculta la segunda carta.
     * @param {BlackjackRules} [options.rules=null] - Instancia de las reglas de Blackjack para evaluar la mano.
     * @returns {Object}
     */
    toJSON(options = { hideHoleCard: false, rules: null }) {
        if (options.hideHoleCard && this.cards.length >= 2) {
            const firstCard = this.cards[0];

            if (!options.rules) {
            throw new Error("Para ocultar la hole card se requiere options.rules.");
            }

            const visibleEvaluation = options.rules.evaluateCards([firstCard]);

            return {
                cards: [
                    firstCard.toJSON(), 
                    { value: 'HIDDEN', suit: 'HIDDEN', isHidden: true }
                ],
                score: visibleEvaluation.total,
                isSoft: visibleEvaluation.isSoft,
                isBust: false,
                isBlackjack: false,
                isFinished: false,
                isStanding: false,
                isSurrendered: false
            };
        }

        const baseJSON = super.toJSON();
        return {
            ...baseJSON,
            score: this.score,
            isSoft: this.isSoft,
            isBust: this.isBust,
            isBlackjack: this.isBlackjack,
            isFinished: this.isFinished,
            isStanding: this.#isStanding,
            isSurrendered: this.#isSurrendered
        };
    }

    /**
     * Serializa la mano a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        const baseJSON = super.toInternalState();
        return {
            ...baseJSON,
            evaluation: this.#evaluation,
            isStanding: this.#isStanding,
            isSurrendered: this.#isSurrendered
        };
    }

    /**
     * Hidrata una instancia de BlackjackHand a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {BlackjackHand}
     */
    static fromInternalState(data) {
        if (!data || !Array.isArray(data.cards)) {
            throw new Error("Datos inválidos para hidratar BlackjackHand.");
        }

        const hydratedCards = data.cards.map(c => Card.fromInternalState(c));
        const hand = new BlackjackHand(hydratedCards);

        hand.#evaluation = data.evaluation;
        hand.#isStanding = Boolean(data.isStanding);
        hand.#isSurrendered = Boolean(data.isSurrendered);

        return hand;
    }
}

module.exports = BlackjackHand;