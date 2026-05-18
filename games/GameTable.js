const BlackjackRules = require("./BlackjackRules");

/**
 * Estados genéricos que comparte cualquier sesión de juego.
 * @readonly
 */
const SESSION_STATES = Object.freeze({
    WAITING: "WAITING",
    ACTIVE: "ACTIVE",
    FINISHED: "FINISHED",
    CANCELED: "CANCELED"
});

/**
 * @class GameTable
 * @description Clase base abstracta para todas las sesiones de juego.
 */
class GameTable {
    /** 
     * ID de la sesión de juego.
     * @type {number} 
     * @private
     */
    #sessionId;

    /** 
     * ID del juego de la sesión.
     * @type {number} 
     * @private
     */
    #gameId;

    /** 
     * Límite mínimo de apuesta
     * @type {number} 
     * @private
     */
    #minBet;

    /** 
     * Límite máximo de apuesta
     * @type {number} 
     * @private
     */
    #maxBet;

    /** 
     * Estado actual de la partida
     * @type {string} 
     * @private
     */
    #status;

    /** 
     * Lista de participantes sentados en la mesa
     * @type {Array} 
     * @private
     */
    #participants = [];

    /** 
     * Límite de asientos
     * @type {number} 
     * @private
     */
    #maxSeats;

    /** 
     * Lista temporal de eventos de dominio ocurridos en la sesión actual.
     * @type {Array<{type: string, payload: Object}>} 
     * @private
     */
    #domainEvents = [];

    /** 
     * Secuencia de eventos.
     * @type {Number>} 
     * @private
     */
    #eventSeq = 0;

    /**
     * Reglas del juego de Blackjack.
     * @type {BlackjackRules} 
     * @private
     */
    #rules = [];

    /**
     * Crea la estructura base de una sesión de juego.
     * @param {Object} config - Configuración de inicialización.
     * @param {number} config.sessionId - ID de la sesión.
     * @param {number} config.gameId - ID del tipo de juego.
     * @param {number} config.minBet - Apuesta mínima permitida.
     * @param {number} config.maxBet - Apuesta máxima permitida.
     * @param {number} [config.maxSeats=5] - Cantidad máxima de jugadores permitidos.
     * @param {string} [config.status=SESSION_STATES.WAITING] - Estado actual.
     * @param {Object} [config.rules] - Instancia de las reglas del juego.
     */
    constructor({ sessionId, gameId, minBet, maxBet, maxSeats = 5, status = SESSION_STATES.WAITING, rules }) {
        // Prevención de instanciación directa (Clase Abstracta)
        if (new.target === GameTable) {
            throw new Error("GameTable es una clase abstracta y no puede ser instanciada directamente.");
        }

        if (!sessionId || !gameId) throw new Error("La mesa requiere un sessionId y un gameId.");
        if (!rules) throw new Error("Se requiere una instancia de reglas.");
        if (minBet < 0 || maxBet < minBet) throw new Error("Límites de apuesta inválidos.");
        if (maxSeats < 1 || !Number.isInteger(maxSeats)) throw new Error("Límites de asientos inválidos.");
        if (!Object.values(SESSION_STATES).includes(status)) throw new Error(`Estado inválido: ${status}`);

        this.#sessionId = sessionId;
        this.#gameId = gameId;
        this.#minBet = Number(minBet);
        this.#maxBet = Number(maxBet);
        this.#maxSeats = Number(maxSeats);
        this.#status = status;
        this.#rules = rules;

        this.#eventSeq = 0;
        this._setParticipants(new Array(this.maxSeats).fill(null));
    }

    // ==========================================
    // GETTERS
    // ==========================================

    /** 
     * ID de la sesión de juego.
     * @type {number}
     */
    get sessionId() { return this.#sessionId; }

    /** 
     * ID del juego de la sesión.
     * @type {number}
     */
    get gameId() { return this.#gameId; }

    /** 
     * Límite mínimo de apuesta
     * @type {number}
     */
    get minBet() { return this.#minBet; }

    /** 
     * Límite máximo de apuesta
     * @type {number}
     */
    get maxBet() { return this.#maxBet; }

    /** 
     * Límite de asientos
     * @type {number}
     */
    get maxSeats() { return this.#maxSeats; }

    /** 
     * Estado actual de la partida
     * @type {string}
     */
    get status() { return this.#status; }

    /** 
     * Lista de participantes sentados en la mesa
     * @type {Array}
     */
    get participants() { return [...this.#participants]; }

    /** 
     * Secuencia de eventos
     * @type {Number}
     */
    get revision() { return this.#eventSeq; }

    /** 
     * Instancia de las reglas del juego.
     * @type {BlackjackRules}
     */
    get rules() { return this.#rules; }

    // ==========================================
    // MÉTODOS PROTEGIDOS (Para uso de las subclases)
    // ==========================================

    /**
     * Cambia el estado de la sesión.
     * @protected
     * @param {string} newStatus - Nuevo estado de SESSION_STATES.
     */
    _setStatus(newStatus) {
        if (!Object.values(SESSION_STATES).includes(newStatus)) {
            throw new Error(`Estado ínvalido: ${newStatus}`);
        }
        this.#status = newStatus;
    }

    /**
     * Fuerza la lista de participantes.
     * @protected
     * @param {Array} participantsArray 
     */
    _setParticipants(participantsArray) {
        if (!Array.isArray(participantsArray)) throw new TypeError("Se esperaba un array de participantes.");
        if (participantsArray.length > this.maxSeats) throw new TypeError("El array de participantes excede el límite de asientos.");
        this.#participants = [...participantsArray];
    }

    // ==========================================
    // LÓGICA COMÚN DE JUEGO
    // ==========================================

    /**
     * Añade un participante a la sesión validando reglas genéricas.
     * @param {Object} participant - Instancia del participante.
     * @param {number} [seatIndex] - Número de asiento específico.
     */
    addParticipant(participant, seatIndex) {
        if (this.#status !== SESSION_STATES.WAITING) {
            throw new Error("No puedes unirte a una partida que ya está activa o finalizada.");
        }
        if (seatIndex < 0 || seatIndex >= this.maxSeats) {
            throw new Error("Número de asiento inválido.");
        }
        if (participant.player.balance < this.#minBet) {
            throw new Error(`Fondos insuficientes. La apuesta mínima es de $${this.#minBet}.`);
        }

        const activePlayersCount = this.#participants.filter(p => p !== null).length;
        if (activePlayersCount >= this.maxSeats) {
            throw new Error("La mesa ha alcanzado su límite máximo de jugadores.");
        }

        if (this.#participants[seatIndex]) {
            throw new Error("El asiento ya está ocupado.");
        }

        if(this.#participants.some(p => p && p.player.id === participant.player.id)) {
            throw new Error("El jugador ya está sentado en esta mesa.");
        }

        this.#participants[seatIndex] = participant;
        this._addDomainEvent('player:joined', { 
            gameId: this.gameId, 
            seatIndex,
            playerId: participant.player.id,
            participantState: participant.toJSON() 
        });
    }

    /**
     * Elimina un participante de la sesión validando reglas genéricas.
     * @param {number} [seatIndex] - Número de asiento específico.
     */
    removeParticipant(seatIndex) {
        if (this.#status !== SESSION_STATES.WAITING) {
            throw new Error("No puedes abandonar una partida que ya está activa o finalizada.");
        }
        if (seatIndex < 0 || seatIndex >= this.maxSeats) {
            throw new Error("Número de asiento inválido.");
        }

        const participant = this.#participants[seatIndex];
        if (!participant) {
            throw new Error("No hay ningún participante en este asiento.");
        }

        this.#participants[seatIndex] = null;

        this._addDomainEvent('player:left', { 
            gameId: this.gameId, 
            seatIndex, 
            playerId: participant.player.id,
            participantState: participant.toJSON()
        });
    }

    // ==========================================
    // GESTIÓN DE EVENTOS DE DOMINIO (DDD)
    // ==========================================

    /**
     * Añade un evento a la lista interna.
     * @param {string} type - El nombre del evento (ej: 'cardDealt', 'playerBust').
     * @param {Object} payload - Los datos asociados al evento.
     * @protected
     */
    _addDomainEvent(type, payload = {}) {
        const seq = ++this.#eventSeq;
        this.#domainEvents.push({
            seq,
            type, 
            payload, 
            timestamp: Date.now(),
            revision: this.#eventSeq
        });
    }

    /**
     * Extrae todos los eventos acumulados y limpia la lista.
     * @returns {Array<{type: string, payload: Object}>}
     */
    pullEvents() {
        const events = [...this.#domainEvents];
        this.#domainEvents = [];
        return events;
    }

    // ==========================================
    // PERSISTENCIA
    // ==========================================

    /**
     * Serializa la sesión a un objeto JSON.
     * @returns {Object}
     */
    toJSON() {
        return {
            sessionId: this.sessionId,
            gameId: this.gameId,
            minBet: this.minBet,
            maxBet: this.maxBet,
            maxSeats: this.maxSeats,
            status: this.status,
            revision: this.revision,
            participants: this.#participants.map(p => (p && typeof p.toJSON === 'function') ? p.toJSON() : p)
        };
    }

    /**
     * Serializa la sesión a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        return {
            sessionId: this.sessionId,
            gameId: this.gameId,
            minBet: this.minBet,
            maxBet: this.maxBet,
            maxSeats: this.maxSeats,
            status: this.status,
            revision: this.revision,
            rulesConfig: this.rules.config,
            participants: this.#participants.map(p => p ? p.toInternalState() : null)
        };
    }

}

module.exports = { GameTable, SESSION_STATES };