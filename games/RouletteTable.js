// backend/games/RouletteTable.js
const crypto = require("crypto");
const { GameTable, SESSION_STATES } = require("./GameTable");
const RouletteRules = require("./RouletteRules");
const RouletteParticipant = require("./RouletteParticipant");

/**
 * @class RouletteTable
 * @extends GameTable
 * @description Motor de Ruleta Europea (0-36) para una sesión.
 */
class RouletteTable extends GameTable {
  #winningNumber = null;
  #winningColor = null;

  constructor(config = {}) {
    const rules = config.rules ? config.rules : RouletteRules.fromConfig(config.rulesConfig || {});
    super({ ...config, rules });
    this.#winningNumber = null;
    this.#winningColor = null;
  }

  get winningNumber() { return this.#winningNumber; }
  get winningColor() { return this.#winningColor; }



  /**
   * Apuesta en estado WAITING. bet es un objeto con {type, amount, ...campos por tipo}.
   */
  placeBet(seatIndex, bet) {
    if (this.status !== SESSION_STATES.WAITING) {
      throw new Error("No se admiten apuestas en este momento.");
    }
    if (!bet || typeof bet.amount !== "number") {
      throw new Error("Apuesta inválida: se requiere amount numérico.");
    }
    if (bet.amount < this.minBet || bet.amount > this.maxBet) {
      throw new Error(`La apuesta debe estar entre $${this.minBet} y $${this.maxBet}.`);
    }

    const participant = this.participants[seatIndex];
    if (!participant) throw new Error("No hay ningún jugador en ese asiento.");
    if (!(participant instanceof RouletteParticipant)) {
      throw new Error("Participante inválido para ruleta.");
    }

    participant.placeBet(bet, this.rules);

    this._addDomainEvent("roulette:betPlaced", {
      seatIndex,
      bet,
      participantState: participant.toJSON(),
      gameState: this.toJSON()
    });
  }

  /**
   * Inicia la ronda: cierra apuestas, gira y resuelve. Termina en FINISHED.
   */
  startRound() {
    if (this.status !== SESSION_STATES.WAITING) throw new Error("La mesa ya está activa o finalizada.");

    const activePlayers = this.participants
      .map((p, index) => ({ p, index }))
      .filter(x => x.p && x.p.bets && x.p.bets.length > 0);

    if (activePlayers.length === 0) throw new Error("No hay apuestas en la mesa para iniciar.");

    this._addDomainEvent("game:started", { gameState: this.toJSON() });

    // Cerrar apuestas de todos
    for (const { p, index } of activePlayers) {
      p.closeRound();
      this._addDomainEvent("roulette:bettingClosed", {
        seatIndex: index,
        participantState: p.toJSON()
      });
    }

    // Girar ruleta europea: número 0..36
    this.#winningNumber = crypto.randomInt(0, 37);
    this.#winningColor = this.rules.getColor(this.#winningNumber);

    this._addDomainEvent("roulette:spun", {
      winningNumber: this.#winningNumber,
      winningColor: this.#winningColor,
      gameState: this.toJSON()
    });

    // Resolver pagos
    for (const { p, index } of activePlayers) {
      p.resolve(this.#winningNumber, this.rules);
      this._addDomainEvent("roulette:participantResolved", {
        seatIndex: index,
        participantState: p.toJSON()
      });
    }

    this._setStatus(SESSION_STATES.FINISHED);
    this._addDomainEvent("game:finished", { gameState: this.toJSON() });
  }

  toJSON() {
    const base = super.toJSON();
    return {
      ...base,
      winningNumber: this.#winningNumber,
      winningColor: this.#winningColor
    };
  }

  toInternalState() {
    const base = super.toInternalState();
    return {
      ...base,
      winningNumber: this.#winningNumber,
      winningColor: this.#winningColor
    };
  }

  static fromInternalState(data) {
    if (!data || !data.sessionId) throw new Error("Datos inválidos para hidratar RouletteTable.");

    const rules = RouletteRules.fromConfig(data.rulesConfig || {});
    const table = new RouletteTable({
      sessionId: data.sessionId,
      gameId: data.gameId,
      minBet: data.minBet,
      maxBet: data.maxBet,
      maxSeats: data.maxSeats,
      status: data.status,
      rules
    });

    table.#winningNumber = (data.winningNumber === null || data.winningNumber === undefined)
      ? null
      : Number(data.winningNumber);
    table.#winningColor = data.winningColor ?? null;

    const hydratedParticipants = (data.participants || []).map(p =>
      p === null ? null : RouletteParticipant.fromInternalState(p)
    );
    table._setParticipants(hydratedParticipants);

    return table;
  }
}

module.exports = RouletteTable;