const { GameTable, SESSION_STATES } = require("./GameTable");
const Shoe = require("./Shoe");
const BlackjackHand = require("./BlackjackHand");
const BlackjackParticipant = require("./BlackjackParticipant");
const BlackjackRules = require("./BlackjackRules");

/**
 * @class BlackjackTable
 * @extends GameTable
 * @description Motor completo de juego en una sesión de Blackjack.
 */
class BlackjackTable extends GameTable {
    /** 
     * Conjunto de barajas (shoe) utilizado en la sesión.
     * @type {Shoe} 
     * @private
     */
    #shoe;

    /** 
     * Mano del crupier.
     * @type {BlackjackHand} 
     * @private
     */
    #dealerHand;

    /**
     * Índice del asiento que tiene el turno activo actual.
     * @type {number} 
     * @private
     */
    #activeSeatIndex;

    /**
     * Crea una instancia de la sesión de Blackjack.
     * @param {Object} config - Configuración base heredada y específica de Blackjack.
     * @param {number} [config.shoeDecks=6] - Cantidad de barajas a usar en el shoe.
     * @param {Shoe} [config.shoe=null] - Instancia de shoe a usar en la mesa.
     * @param {BlackjackRules} [config.rules] - Instancia de las reglas de Blackjack.
     */
    constructor(config={ shoe: null, shoeDecks: 6 }) {
        const rules = config.rules || new BlackjackRules(config.rulesConfig);
        super({ ...config, rules });

        if (config.shoe instanceof Shoe) {
            this.#shoe = config.shoe;
        } else {
            this.#shoe = Shoe.createFullShoe("FRENCH", config.shoeDecks);
            this.#shoe.shuffle();
        }
        
        this.#dealerHand = new BlackjackHand();
        this.#activeSeatIndex = -1;
    }

    // ==========================================
    // GETTERS
    // ==========================================

    /** 
     * Zapato actual de la mesa.
     * @type {Shoe}
    */
    get shoe() { return this.#shoe; }

    /**
     * Mano del crupier.  
     * @type {BlackjackHand}
    */
    get dealerHand() { return this.#dealerHand; }

    /** 
     * Índice del asiento con el turno actual.
     * @type {number}
    */
    get activeSeatIndex() { return this.#activeSeatIndex; }

    /**
     * Devuelve el participante del turno actual.
     * @type {BlackjackParticipant|null}
     */
    get activeParticipant() {
        if (this.status !== SESSION_STATES.ACTIVE || this.#activeSeatIndex === -1) return null;
        return this.participants[this.#activeSeatIndex];
    }

    // ==========================================
    // GESTIÓN DE LA MESA Y APUESTAS
    // ==========================================

    /**
     * Permite a un jugador sentado colocar su apuesta inicial.
     * @param {number} seatIndex - Índice del asiento del jugador.
     * @param {number} amount - Cantidad a apostar.
     */
    placeBet(seatIndex, amount) {
        if (this.status !== SESSION_STATES.WAITING) throw new Error("No se admiten apuestas en este momento.");
        if (amount < this.minBet || amount > this.maxBet) {
            throw new Error(`La apuesta debe estar entre $${this.minBet} y $${this.maxBet}.`);
        }

        const participant = this.participants[seatIndex];
        if (!participant) throw new Error("No hay ningún jugador en ese asiento.");

        participant.placeInitialBet(amount);
    }

    // ==========================================
    // FLUJO DEL JUEGO
    // ==========================================

    /**
     * Inicia la ronda repartiendo las cartas iniciales.
     */
    startRound() {
        if (this.status !== SESSION_STATES.WAITING) throw new Error("La mesa ya está activa.");

        // Verificar que haya al menos un jugador con apuesta
        const activePlayers = this.participants.map((participant, index) => ({participant, index})).filter(p => p.participant !== null && p.participant.handsData.length > 0);
        if (activePlayers.length === 0) throw new Error("No hay apuestas en la mesa para iniciar.");

        this._setStatus(SESSION_STATES.ACTIVE);
        this.#dealerHand = new BlackjackHand();
        this._addDomainEvent('game:started', { gameState: this.toJSON() });

        // Reparto inicial: 2 cartas a cada jugador con apuesta, 2 al dealer
        for (let i = 0; i < 2; i++) {
            for (const {index, participant} of activePlayers) {
                const card = this.#shoe.draw();
                participant.handsData[0].hand.addCard(card);
                participant.handsData[0].hand.updateEvaluation(this.rules, {
                    context: { handsCount: participant.handsData.length, isFromSplit: false }
                });

                this._addDomainEvent('card:dealt', { 
                    seatIndex: index,
                    handIndex: 0,
                    card: card.toJSON(),
                    participantState: participant.toJSON()
                });
            }
            const dealerCard = this.#shoe.draw();
            this.#dealerHand.addCard(dealerCard);
            this.#dealerHand.updateEvaluation(this.rules);

            const isHidden = i === 1;            
            this._addDomainEvent('card:dealt', { 
                target: 'dealer',
                card: isHidden ? { value: 'HIDDEN', suit: 'HIDDEN', isHidden: true } : dealerCard.toJSON(),
                isHidden: isHidden,
                handState: this.#dealerHand.toJSON({ hideHoleCard: isHidden, rules: this.rules })
            });
        }

        // Buscar el primer jugador con turno válido
        this.#activeSeatIndex = -1;
        this.#advanceTurnIfNeeded();
    }

    /**
     * Delega una acción al participante actual verificando su turno.
     * @param {number} seatIndex - El asiento que intenta hacer la acción (para seguridad).
     * @param {string} action - La acción a ejecutar ('hit', 'stand', 'doubleDown', 'split').
     */
    executePlayerAction(seatIndex, action) {
        if (this.status !== SESSION_STATES.ACTIVE) throw new Error("El juego no está activo.");
        if (this.#activeSeatIndex !== seatIndex) throw new Error("No es tu turno.");
        if (!this.activeParticipant) throw new Error("Participante no encontrado.");

        const participant = this.activeParticipant;

        if(participant.isFinished) {
            this._addDomainEvent("turn:skipped", {
            seatIndex,
            participantState: participant.toJSON(),
            reason: "participant.isFinished"
            });

            this.#advanceTurnIfNeeded();
            return;
        }

        let card;
        const beforeHandIndex = participant.activeHandIndex;

        switch (action.toLowerCase()) {
            case 'hit':
                card = this.#shoe.draw();
                participant.hit(card, this.rules);

                this._addDomainEvent('card:dealt', { 
                    seatIndex, 
                    handIndex: beforeHandIndex, 
                    card: card.toJSON(), 
                    participantState: participant.toJSON() 
                });
                
                this._addDomainEvent("player:hit", {
                    seatIndex,
                    handIndex: beforeHandIndex,
                    participantState: participant.toJSON()
                });

                if(participant.activeHand && participant.activeHand.isBust) {
                    this._addDomainEvent('player:bust', { 
                        seatIndex, 
                        handIndex: beforeHandIndex, 
                        participantState: participant.toJSON() 
                    });
                }
                break;

            case 'stand':
                participant.stand();
                this._addDomainEvent('player:stand', { 
                    seatIndex, 
                    handIndex: beforeHandIndex, 
                    participantState: participant.toJSON() 
                });
                break;

            case 'doubledown':
                card = this.#shoe.draw();
                participant.doubleDown(card, this.rules);

                this._addDomainEvent('player:doubleDown', { 
                    seatIndex, 
                    handIndex: beforeHandIndex, 
                    card: card.toJSON(), 
                    participantState: participant.toJSON()
                });

                if(participant.activeHand && participant.activeHand.isBust) {
                    this._addDomainEvent('player:bust', { 
                        seatIndex, 
                        handIndex: beforeHandIndex, 
                        participantState: participant.toJSON() 
                    });
                }
                break;

            case 'split':
                participant.split(this.rules);
                this._addDomainEvent('player:split', { 
                    seatIndex, 
                    handIndex: beforeHandIndex, 
                    participantState: participant.toJSON() 
                });
                break;

            case 'surrender':
                participant.surrender();
                this._addDomainEvent('player:surrender', { 
                    seatIndex, 
                    handIndex: beforeHandIndex, 
                    participantState: participant.toJSON() 
                });
                break;

            default:
                throw new Error("Acción desconocida.");
        }

        this._addDomainEvent("player:actionResolved", {
            seatIndex,
            action,
            handIndex: beforeHandIndex,
            participantState: participant.toJSON(),
            gameState: this.toJSON()
        });
        
        if (participant.isFinished) {
            this._addDomainEvent('player:turnFinished', { 
                seatIndex, 
                participantState: participant.toJSON() 
            });
            
            this.#advanceTurnIfNeeded();
        }
    }

    // ==========================================
    // MÉTODOS PRIVADOS DE CONTROL
    // ==========================================

    /**
     * Avanza al siguiente participante activo. Si todos terminaron, juega el Dealer.
     * @private
     */
    #advanceTurnIfNeeded() {
        const initialSeatIndex = this.#activeSeatIndex;
        
        // Mientras el asiento actual sea null, no tenga apuestas, o haya terminado, avanzamos
        while (
            this.#activeSeatIndex < this.maxSeats &&
            (
                !this.participants[this.#activeSeatIndex] ||
                this.participants[this.#activeSeatIndex].handsData.length === 0 ||
                this.participants[this.#activeSeatIndex].isFinished
            )
        ) {
            this.#activeSeatIndex++;
        }

        if (this.#activeSeatIndex !== initialSeatIndex) {
            // Si superamos los asientos, le toca al Dealer
            if (this.#activeSeatIndex >= this.maxSeats) {
                this._addDomainEvent('dealer:turn_started', {
                    dealerHand: this.#dealerHand.toJSON(),
                    gameState: this.toJSON()
                });
                this.#playDealerTurn();
            } else {
                this._addDomainEvent('turn:changed', { 
                    activeSeatIndex: this.#activeSeatIndex, 
                    participantState: this.activeParticipant.toJSON() 
                });
            }
        }
    }

    /**
     * Lógica automática del crupier.
     * @private
     */
    #playDealerTurn() {
        this._addDomainEvent('dealer:reveal', { handState: this.#dealerHand.toJSON() });

        this.#dealerHand.updateEvaluation(this.rules);

        // El crupier pide (hit) en 16 y se planta (stand) en 17 o más.
        while (this.rules.shouldDealerHit(this.#dealerHand.score, this.#dealerHand.isSoft)) {
            const card = this.#shoe.draw();
            this.#dealerHand.addCard(card);
            this.#dealerHand.updateEvaluation(this.rules);

            this._addDomainEvent("dealer:hit", {
                card: card.toJSON(),
                handState: this.#dealerHand.toJSON()
            });

            if (this.#dealerHand.isBust) {
            this._addDomainEvent("dealer:bust", {
                handState: this.#dealerHand.toJSON()
            });
            break;
            }
        }

        if(!this.#dealerHand.isFinished) {
            this.#dealerHand.stand();
            this._addDomainEvent('dealer:stand', { handState: this.#dealerHand.toJSON() });
        }

        this.#resolvePayouts();
        this._setStatus(SESSION_STATES.FINISHED);
        this._addDomainEvent('game:finished', { 
            gameState: this.toJSON() 
        });
    }

    /**
     * Resuelve los pagos, actualizando los balances (RAM) de los jugadores.
     * @private
     */
    #resolvePayouts() {
        const dealerHand = this.#dealerHand;

        for (const [seatIndex, participant] of this.participants.entries()) {
            if (!participant || participant.handsData.length === 0) continue;

            participant.handsData.forEach((handData, handIndex) => {
                const playerHand = handData.hand;
                const bet = Number(handData.bet);

                const result = this.#determineHandResult(playerHand, dealerHand);
                const multiplier = this.rules.getPayoutMultiplier(result);
                const refund = bet * ( 1+ multiplier );

                participant.setHandResult(handIndex, result, refund);
                
                //Aplicar pago
                if (refund > 0) {
                    participant.player.addFunds(refund);
                }

                this._addDomainEvent("player:payout", {
                    seatIndex,
                    handIndex,
                    result,
                    bet,
                    multiplier,
                    refund,
                    participantState: participant.toJSON(),
                    dealerHand: dealerHand.toJSON()
                });
            })
        }
    }

    /**
     * Método privado de apoyo para comparar estados.
     * @param {BlackjackHand} playerHand - La mano del jugador.
     * @param {BlackjackHand} dealerHand - La mano del crupier.
     * @private
     */
    #determineHandResult(playerHand, dealerHand) {
        let result = "loss";
        
        if (playerHand.isSurrendered) result = "surrender";
        else if (playerHand.isBlackjack) result = dealerHand.isBlackjack ? "push" : "blackjack";
        else if ((playerHand.score > dealerHand.score || dealerHand.isBust) && !playerHand.isBust) result = "win";
        else if (playerHand.score === dealerHand.score && !playerHand.isBust) result = "push";
        
        return result;
    }

    // ==========================================
    // PERSISTENCIA
    // ==========================================

    /**
     * Serializa la sesión a un objeto JSON.
     * @returns {Object}
     */
    toJSON() {
        const baseJSON = super.toJSON();
        const isActive = this.status === SESSION_STATES.ACTIVE;

        return {
            ...baseJSON,
            shoe: this.shoe.toJSON(), 
            dealerHand: this.dealerHand.toJSON({ hideHoleCard: isActive, rules: this.rules }),
            activeSeatIndex: this.activeSeatIndex
        };
    }

    /**
     * Serializa la sesión a un objeto JSON con todos los datos internos.
     * @returns {Object}
     */
    toInternalState() {
        const baseJSON = super.toInternalState();
        return {
            ...baseJSON,
            shoe: this.#shoe.toInternalState(),
            dealerHand: this.#dealerHand.toInternalState(),
            activeSeatIndex: this.#activeSeatIndex
        };
    }

    /**
     * Hidrata una instancia de BlackjackTable a partir de un objeto JSON recuperado de la BD.
     * @param {Object} data 
     * @returns {BlackjackTable}
     */
    static fromInternalState(data) {
        if (!data || !data.sessionId) throw new Error("Datos inválidos para hidratar BlackjackTable.");

        const hydratedShoe = Shoe.fromInternalState(data.shoe);

        const table = new BlackjackTable({
            sessionId: data.sessionId,
            gameId: data.gameId,
            minBet: data.minBet,
            maxBet: data.maxBet,
            maxSeats: data.maxSeats,
            status: data.status,
            rulesConfig: data.rulesConfig,
            shoe: hydratedShoe
        });

        table.#dealerHand = BlackjackHand.fromInternalState(data.dealerHand);
        table.#activeSeatIndex = Number(data.activeSeatIndex);

        // Hidratar array de participantes (respetando los asientos con null)
        const hydratedParticipants = data.participants.map(p =>
            p === null ? null : BlackjackParticipant.fromInternalState(p)
        );
        table._setParticipants(hydratedParticipants);

        table.participants.forEach(p => {
            if (p) p.handsData.forEach(h => h.hand.updateEvaluation(table.rules));
        });

        return table;
    }
}

module.exports = BlackjackTable;