// backend/games/RouletteParticipant.js
const Player = require("./Player");

/**
 * @class RouletteParticipant
 * @description Jugador sentado en Ruleta: gestiona apuestas de la ronda y resultados.
 */
class RouletteParticipant {
  #player;
  #bets; // Array<{ bet: Object, result: "win"|"loss", net: number, payoutMultiplier: number }>
  #roundClosed;

  constructor(player) {
    if (!(player instanceof Player)) {
      throw new TypeError("Se requiere una instancia válida de Player.");
    }
    this.#player = player;
    this.#bets = [];
    this.#roundClosed = false;
  }

  get player() { return this.#player; }
  get bets() { return this.#bets.map(b => ({ ...b, bet: { ...b.bet } })); }
  get roundClosed() { return this.#roundClosed; }

  /**
   * Añade una apuesta a la ronda (deduce fondos inmediatamente).
   * @param {Object} bet
   * @param {RouletteRules} rules
   */
  placeBet(bet, rules) {
    if (this.#roundClosed) throw new Error("La ronda está cerrada: no se admiten apuestas.");
    rules.validateBet(bet);
    this.#player.deductFunds(bet.amount);

    this.#bets.push({
      bet: { ...bet },
      result: null,
      net: 0,
      payoutMultiplier: null
    });
  }

  /**
   * Cierra la ronda de este participante (ya no acepta apuestas).
   */
  closeRound() {
    this.#roundClosed = true;
  }

  /**
   * Resuelve apuestas contra un número ganador y actualiza balance.
   * @param {number} winningNumber
   * @param {RouletteRules} rules
   */
  resolve(winningNumber, rules) {
    this.closeRound();

    for (const entry of this.#bets) {
      const outcome = rules.computeNetResult(entry.bet, winningNumber);
      entry.result = outcome.win ? "win" : "loss";
      entry.net = outcome.net;
      entry.payoutMultiplier = outcome.payoutMultiplier;

      // Si outcome.net es positivo, abonamos ganancias. Si es negativo, ya se dedujo al apostar.
      if (outcome.net > 0) {
        this.#player.addFunds(outcome.net + entry.bet.amount); 
        // Nota: se abona "beneficio + devolución de apuesta".
        // Si prefieres solo beneficio, ajusta esta línea.
      }
    }
  }

  toJSON() {
    return {
      player: this.#player.toJSON(),
      bets: this.#bets.map(e => ({
        bet: e.bet,
        result: e.result,
        net: e.net,
        payoutMultiplier: e.payoutMultiplier
      })),
      roundClosed: this.#roundClosed
    };
  }

  toInternalState() {
    return this.toJSON();
  }

  static fromInternalState(data) {
    if (!data || !data.player || !Array.isArray(data.bets)) {
      throw new Error("Datos inválidos para hidratar RouletteParticipant.");
    }
    const hydratedPlayer = Player.fromInternalState(data.player);
    const p = new RouletteParticipant(hydratedPlayer);

    p.#bets = data.bets.map(e => ({
      bet: { ...e.bet },
      result: e.result ?? null,
      net: Number(e.net ?? 0),
      payoutMultiplier: e.payoutMultiplier ?? null
    }));
    p.#roundClosed = Boolean(data.roundClosed);
    return p;
  }
}

module.exports = RouletteParticipant;