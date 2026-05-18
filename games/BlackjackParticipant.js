const Player = require("./Player");
const BlackjackHand = require("./BlackjackHand");
const Card = require("./Card");

/**
 * @class BlackjackParticipant
 * @description Representa a un jugador sentado en una mesa de Blackjack.
 * Gestiona sus apuestas, sus manos y su estado de turno.
 */
class BlackjackParticipant {
    #isHost
    /**
     * El jugador asociado a este asiento.
     * @type {Player}
     * @private
     */
    #player;

    /**
     * Array que contiene las manos del jugador y la apuesta asociada a cada una.
     * @type {Array<{hand: BlackjackHand, bet: number, result: string, win: number}>}
     * @private
     */
    #handsData;

    /**
     * Índice de la mano que se está jugando actualmente.
     * @type {number}
     * @private
     */
    #activeHandIndex;

    /**
     * Crea un participante de Blackjack.
     * @param {Player} player - La instancia del jugador.
     */
    constructor(player, isHost = false) {
        if (!(player instanceof Player)) {
            throw new TypeError("Se requiere una instancia válida de Player para crear el participante.");
        }
        this.#player = player;
        this.#isHost = isHost;
        this.#handsData = [];
        this.#activeHandIndex = 0;
    }

    // ==========================================
    // GETTERS BÁSICOS
    // ==========================================

    get isHost() { return this.#isHost; }
    get player() { return this.#player; }
    get handsData() { 
        return this.#handsData.map(data => ({
            hand: data.hand,
            bet: data.bet,
            result: data.result,
            win: data.win
        }));
    }
    get activeHandIndex() { return this.#activeHandIndex; }

    /**
     * Obtiene la mano actual que el jugador está tomando decisiones.
     * @returns {BlackjackHand|null}
     */
    get activeHand() {
        if (this.#handsData.length === 0) return null;
        return this.#handsData[this.#activeHandIndex].hand;
    }

    /**
     * Verifica si el participante ha terminado todas sus acciones en este turno.
     * @returns {boolean}
     */
    get isFinished() {
        if (this.#handsData.length === 0) return false;

        return this.#handsData.every(data => data.hand.isFinished);
    }

    // ==========================================
    // ACCIONES DEL JUGADOR (REGLAS DE NEGOCIO)
    // ==========================================

    /**
     * Coloca la apuesta inicial y crea la primera mano.
     * @param {number} amount - Cantidad a apostar.
     */
    placeInitialBet(amount) {
        if (this.#handsData.length > 0) throw new Error("Ya existe una apuesta en la mesa.");

        this.#player.deductFunds(amount);

        this.#handsData.push({
            hand: new BlackjackHand(),
            bet: amount,
            result: null,
            win: 0
        });
        this.#activeHandIndex = 0;
    }

    /**
     * Añade una carta a la mano activa (Hit).
     * @param {Card} card - La carta extraída del Shoe.
     * @param {BlackjackRules} rules - Las reglas del juego.
     */
    hit(card, rules) {
        const currentData = this.#getCurrentHandDataValidating();
        currentData.hand.addCard(card);

        const context = {
            handsCount: this.#handsData.length,
            isFromSplit: this.#handsData.length > 1
        };
        currentData.hand.updateEvaluation(rules, { context });
        
        if (currentData.hand.isFinished) {
            this.#advanceToNextHand();
        }
    }

    /**
     * El jugador se planta en la mano activa (Stand).
     */
    stand() {
        const currentData = this.#getCurrentHandDataValidating();
        currentData.hand.stand();
        this.#advanceToNextHand();
    }

    /**
     * Dobla la apuesta de la mano activa, recibe una carta y se planta (Double Down).
     * @param {Card} card - La única carta que se recibirá.
     * @param {BlackjackRules} rules - Las reglas del juego.
     */
    doubleDown(card, rules) {
        const currentData = this.#getCurrentHandDataValidating();

        if (!currentData.hand.canDouble) {
            throw new Error("No se puede doblar esta mano.");
        }

        // Deducir fondos adicionales (iguales a la apuesta original)
        this.#player.deductFunds(currentData.bet);
        currentData.bet *= 2;

        currentData.hand.addCard(card);

        const context = {
            handsCount: this.#handsData.length,
            isFromSplit: this.#handsData.length > 1
        };
        currentData.hand.updateEvaluation(rules, { context });

        // El Double Down obliga a plantarse, independientemente de la carta recibida
        if (!currentData.hand.isFinished) {
            currentData.hand.stand();
        }
        this.#advanceToNextHand();
    }

    setHandResult(handIndex, result, winAmount = 0) {
        if(!this.#handsData[handIndex]) return;
        this.#handsData[handIndex].result = result;
        this.#handsData[handIndex].win = winAmount;
    }

    /**
     * Divide la mano activa en dos manos separadas (Split).
     */
    split(rules) {
        const currentData = this.#getCurrentHandDataValidating();

        if (!currentData.hand.canSplit || this.#handsData.length >= 4) {
            throw new Error("Las cartas no permiten dividir.");
        }

        // Exige una apuesta idéntica para la nueva mano
        this.#player.deductFunds(currentData.bet);

        // Extraer las cartas actuales
        const originalCards = currentData.hand.cards;

        // Modificar la mano actual dejando solo la primera carta
        currentData.hand = new BlackjackHand([originalCards[0]]);

        // Crear la nueva mano con la segunda carta y la misma apuesta
        const newHand = new BlackjackHand([originalCards[1]]);

        // Insertar la nueva mano justo después de la actual (importante para mantener el orden visual)
        this.#handsData.splice(this.#activeHandIndex + 1, 0, {
            hand: newHand,
            bet: currentData.bet,
            result: null,
            win: 0
        });


        const context = {
            handsCount: this.#handsData.length,
            isFromSplit: true
        };
        this.#handsData.forEach(h => h.hand.updateEvaluation(rules, { context }));
    }

    /**
     * Se rinde en la mano inicial, recuperando la mitad de la apuesta (Surrender).
     */
    surrender() {
        const currentData = this.#getCurrentHandDataValidating();
        currentData.hand.surrender();
        this.#advanceToNextHand();
    }

    // ==========================================
    // MÉTODOS PRIVADOS DE CONTROL
    // ==========================================

    /**
     * Valida que exista una mano activa jugable.
     * @private
     * @returns {{hand: BlackjackHand, bet: number}}
     */
    #getCurrentHandDataValidating() {
        if (this.isFinished) throw new Error("El turno de este jugador ha finalizado.");
        const currentData = this.#handsData[this.#activeHandIndex];
        if (!currentData) throw new Error("No hay una mano activa válida.");
        if (currentData.hand.isFinished) throw new Error("La mano actual ya está finalizada.");

        return currentData;
    }

    /**
     * Avanza el índice a la siguiente mano si el jugador hizo Split.
     * @private
     */
    #advanceToNextHand() {
        // Busca la siguiente mano que no esté terminada
        while (
            this.#activeHandIndex < (this.#handsData.length - 1) &&
            this.#handsData[this.#activeHandIndex].hand.isFinished
        ) {
            this.#activeHandIndex++; 
        }
    }

    // ==========================================
    // PERSISTENCIA (Para Redis / Base de datos)
    // ==========================================

    /**
     * Serializa el participante a un objeto JSON puro.
     * @returns {Object}
     */
    toJSON() {
        return {
            player: this.#player.toJSON(),
            isHost: this.#isHost,
            handsData: this.#handsData.map(data => ({
                hand: data.hand.toJSON(),
                bet: data.bet,
                result: data.result,
                win: data.win
            })),
            activeHandIndex: this.#activeHandIndex,
            isFinished: this.isFinished
        };
    }

    /**
     * Serializa el participante a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return {
            player: this.#player.toInternalState(),
            isHost: this.#isHost,
            handsData: this.#handsData.map(data => ({
                hand: data.hand.toInternalState(),
                bet: data.bet,
                result: data.result,
                win: data.win
            })),
            activeHandIndex: this.#activeHandIndex,
            isFinished: this.isFinished
        };
    }

    /**
     * Hidrata una instancia de BlackjackParticipant a partir de un objeto JSON.
     * @param {Object} data 
     * @returns {BlackjackParticipant}
     */
    static fromInternalState(data) {
        if (!data || !data.player || !Array.isArray(data.handsData)) {
            throw new Error("Datos inválidos para hidratar BlackjackParticipant.");
        }

        const hydratedPlayer = Player.fromInternalState(data.player);
        const participant = new BlackjackParticipant(hydratedPlayer, data.isHost);

        // Reconstruimos el array de manos y apuestas
        participant.#handsData = data.handsData.map(item => ({
            hand: BlackjackHand.fromInternalState(item.hand),
            bet: Number(item.bet),
            result: String(item.result),
            win: Number(item.win)
        }));

        participant.#activeHandIndex = Number(data.activeHandIndex);

        return participant;
    }
}

module.exports = BlackjackParticipant;