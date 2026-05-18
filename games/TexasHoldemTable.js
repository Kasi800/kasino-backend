// backend/games/TexasHoldemTable.js
const { GameTable, SESSION_STATES } = require("./GameTable");
const Shoe = require("./Shoe");
const Card = require("./Card");
const TexasHoldemRules = require("./TexasHoldemRules");
const TexasHoldemParticipant = require("./TexasHoldemParticipant");

class TexasHoldemTable extends GameTable {
  #shoe;
  #community = [];
  #pot = 0;

  #dealerIndex = -1;
  #sbIndex = -1;
  #bbIndex = -1;
  #activeSeatIndex = -1;
  #firstToActIndex = -1;

  #phase = "WAITING"; // PREFLOP/FLOP/TURN/RIVER/SHOWDOWN
  #currentBet = 0;
  #lastAggressor = -1;

  constructor(config = {}) {
    const rules = config.rules ? config.rules : new TexasHoldemRules(config.rulesConfig || {});
    super({ ...config, rules });

    this.#shoe = Shoe.createFullShoe("FRENCH", 1);
    this.#shoe.shuffle();
  }

  get phase() { return this.#phase; }
  get pot() { return this.#pot; }
  get community() { return this.#community.map(c => ({ ...c })); }
  get activeSeatIndex() { return this.#activeSeatIndex; }
  get dealerIndex() { return this.#dealerIndex; }
  get sbIndex() { return this.#sbIndex; }
  get bbIndex() { return this.#bbIndex; }
  get currentBet() { return this.#currentBet; }

  // ----------------------------
  // START ROUND
  // ----------------------------
  startRound() {
    if (this.status !== SESSION_STATES.WAITING) throw new Error("La mesa ya está activa o finalizada.");

    const seated = this.#seatedIndexes();
    if (seated.length < this.rules.config.minPlayers) {
      throw new Error("No hay suficientes jugadores para iniciar la mano.");
    }

    // reset
    this.#community = [];
    this.#pot = 0;
    this.#phase = "PREFLOP";
    this.#currentBet = 0;
    this.#lastAggressor = -1;

    this.#shoe = Shoe.createFullShoe("FRENCH", 1);
    this.#shoe.shuffle();

    for (const idx of seated) {
      this.participants[idx].resetForNewHand();
      this.participants[idx].resetBettingRound();
    }

    // mover dealer
    this.#dealerIndex = this.#nextIndex(this.#dealerIndex, seated);
    this.#sbIndex = this.#nextIndex(this.#dealerIndex, seated);
    this.#bbIndex = this.#nextIndex(this.#sbIndex, seated);

    // blinds
    this.#postBlind(this.#sbIndex, this.rules.smallBlind, "SMALL_BLIND");
    this.#postBlind(this.#bbIndex, this.rules.bigBlind, "BIG_BLIND");
    this.#currentBet = this.rules.bigBlind;
    this.#lastAggressor = this.#bbIndex;

    // deal hole cards
    for (let r = 0; r < 2; r++) {
      for (const idx of this.#orderFrom(this.#sbIndex, seated)) {
        const c = this.#shoe.draw(); // Card
        const p = this.participants[idx];
        if (r === 0) {
          // primera carta: creamos placeholder para segunda
          p.setHoleCards(c, new Card("HIDDEN", "HIDDEN"));
        } else {
          const existing = p.holeHand.cards;
          p.setHoleCards(existing[0], c);
        }
      }
    }

    this._setStatus(SESSION_STATES.ACTIVE);
    this._addDomainEvent("game:started", { gameState: this.toJSON() });

    // primer turno: siguiente al BB
    this.#activeSeatIndex = this.#nextIndex(this.#bbIndex, this.#activePlayersIndexes());
    this.#firstToActIndex = this.#activeSeatIndex;
    this._addDomainEvent("turn:changed", { activeSeatIndex: this.#activeSeatIndex, gameState: this.toJSON() });
  }

  startNewRound() {
    if (this.status !== SESSION_STATES.FINISHED) throw new Error("La mano no ha finalizado aún.");

    this.#community = [];
    this.#pot = 0;
    this.#phase = "WAITING";
    this.#currentBet = 0;
    this.#lastAggressor = -1;
    this.#activeSeatIndex = -1;

    this._setStatus(SESSION_STATES.WAITING);
    this._addDomainEvent("game:new_round", { gameState: this.toJSON() });
  }

  // ----------------------------
  // GAME:ACTION
  // ----------------------------
  executePlayerAction(seatIndex, action) {
    if (this.status !== SESSION_STATES.ACTIVE) throw new Error("El juego no está activo.");
    if (seatIndex !== this.#activeSeatIndex) throw new Error("No es tu turno.");

    const p = this.participants[seatIndex];
    if (!p || p.folded) throw new Error("Participante inválido.");

    const act = String(action || "").toUpperCase();

    if (act === "FOLD") {
      p.fold();
      this._addDomainEvent("player:actionResolved", { seatIndex, action: "FOLD", participantState: p.toJSON(), gameState: this.toJSON() });
      return this.#advanceAfterAction();
    }

    if (act === "CHECK") {
      if (p.committedThisRound !== this.#currentBet) throw new Error("No puedes CHECK: debes igualar.");
      p.check();
      this._addDomainEvent("player:actionResolved", { seatIndex, action: "CHECK", participantState: p.toJSON(), gameState: this.toJSON() });
      return this.#advanceAfterAction();
    }

    if (act === "CALL") {
      p.callIntent(); // deja intent pendiente para GAME:BET
      this._addDomainEvent("player:intentSet", { seatIndex, intent: "CALL" });
      return;
    }

    if (act === "BET") {
      p.betIntent();
      this._addDomainEvent("player:intentSet", { seatIndex, intent: "BET" });
      return;
    }

    if (act === "RAISE") {
      p.raiseIntent();
      this._addDomainEvent("player:intentSet", { seatIndex, intent: "RAISE" });
      return;
    }

    throw new Error(`Acción no soportada: ${action}`);
  }

  // ----------------------------
  // GAME:BET -> { seatIndex, amount }
  // ----------------------------
  placeBet(seatIndex, amount) {
    if (this.status !== SESSION_STATES.ACTIVE) throw new Error("El juego no está activo.");
    if (seatIndex !== this.#activeSeatIndex) throw new Error("No es tu turno.");

    const p = this.participants[seatIndex];
    if (!p || p.folded) throw new Error("Participante inválido.");

    const intent = p.pendingIntent;

    if (intent === "CALL") {
      const need = Math.max(0, this.#currentBet - p.committedThisRound);
      const committed = p.commit(need);
      this.#pot += committed;
      p.clearPendingIntent();

      this._addDomainEvent("player:actionResolved", { seatIndex, action: "CALL", amount: committed, participantState: p.toJSON(), gameState: this.toJSON() });
      return this.#advanceAfterAction();
    }

    if (intent === "BET") {
      if (this.#currentBet !== 0) throw new Error("No puedes BET: ya existe apuesta, usa RAISE/CALL/FOLD.");
      const committed = p.commit(amount);
      this.#pot += committed;

      this.#currentBet = p.committedThisRound;
      this.#lastAggressor = seatIndex;
      p.clearPendingIntent();

      this._addDomainEvent("player:actionResolved", { seatIndex, action: "BET", amount: committed, participantState: p.toJSON(), gameState: this.toJSON() });
      return this.#advanceAfterAction();
    }

    if (intent === "RAISE") {
      if (this.#currentBet === 0) throw new Error("No puedes RAISE: no hay apuesta previa, usa BET.");
      const raiseTo = Number(amount);
      if (isNaN(raiseTo) || raiseTo <= this.#currentBet) throw new Error("RAISE inválido: debe ser mayor que la apuesta actual.");

      const need = Math.max(0, raiseTo - p.committedThisRound);
      const committed = p.commit(need);
      this.#pot += committed;

      this.#currentBet = Math.max(this.#currentBet, p.committedThisRound);
      this.#lastAggressor = seatIndex;
      p.clearPendingIntent();

      this._addDomainEvent("player:actionResolved", { seatIndex, action: "RAISE", amount: committed, raiseTo: this.#currentBet, participantState: p.toJSON(), gameState: this.toJSON() });
      return this.#advanceAfterAction();
    }

    // fallback: si no hay intent, intentamos CALL automático
    const need = Math.max(0, this.#currentBet - p.committedThisRound);
    const committed = p.commit(need);
    this.#pot += committed;

    this._addDomainEvent("player:actionResolved", { seatIndex, action: "CALL_AUTO", amount: committed, participantState: p.toJSON(), gameState: this.toJSON() });
    return this.#advanceAfterAction();
  }

  // ----------------------------
  // Turnos / fases
  // ----------------------------
  #advanceAfterAction() {
    const alive = this.#activePlayersIndexes();
    if (alive.length === 1) {
      const winner = this.participants[alive[0]];
      winner.player.addFunds(this.#pot);
      this.#phase = "SHOWDOWN";
      this._setStatus(SESSION_STATES.FINISHED);
      this._addDomainEvent("poker:winByFold", { seatIndex: alive[0], pot: this.#pot, gameState: this.toJSON() });
      this._addDomainEvent("game:finished", { gameState: this.toJSON() });
      return;
    }

    if (this.#isBettingRoundComplete()) {
      return this.#advancePhase();
    }

    this.#activeSeatIndex = this.#nextIndex(this.#activeSeatIndex, alive);
    this._addDomainEvent("turn:changed", { activeSeatIndex: this.#activeSeatIndex, gameState: this.toJSON() });
  }

  #advancePhase() {
    for (const idx of this.#activePlayersIndexes()) this.participants[idx].resetBettingRound();
    this.#currentBet = 0;
    this.#lastAggressor = -1;

    if (this.#phase === "PREFLOP") {
      this.#community.push(this.#shoe.draw().toJSON(), this.#shoe.draw().toJSON(), this.#shoe.draw().toJSON());
      this.#phase = "FLOP";
      this._addDomainEvent("poker:communityDealt", { phase: "FLOP", community: this.community, gameState: this.toJSON() });
    } else if (this.#phase === "FLOP") {
      this.#community.push(this.#shoe.draw().toJSON());
      this.#phase = "TURN";
      this._addDomainEvent("poker:communityDealt", { phase: "TURN", community: this.community, gameState: this.toJSON() });
    } else if (this.#phase === "TURN") {
      this.#community.push(this.#shoe.draw().toJSON());
      this.#phase = "RIVER";
      this._addDomainEvent("poker:communityDealt", { phase: "RIVER", community: this.community, gameState: this.toJSON() });
    } else if (this.#phase === "RIVER") {
      return this.#showdown();
    }

    const alive = this.#activePlayersIndexes();
    this.#activeSeatIndex = this.#nextIndex(this.#dealerIndex, alive);
    this.#firstToActIndex = this.#activeSeatIndex;
    this._addDomainEvent("turn:changed", { activeSeatIndex: this.#activeSeatIndex, gameState: this.toJSON() });
  }

  #showdown() {
    this.#phase = "SHOWDOWN";

    const alive = this.#activePlayersIndexes();
    const results = alive.map(idx => {
      const p = this.participants[idx];
      const cards7 = [...p.holeHand.cards.map(c => c.toJSON ? c.toJSON() : c), ...this.community];
      const ev = this.rules.evaluate7(cards7);
      return { seatIndex: idx, eval: ev };
    });

    let best = results[0];
    for (const r of results.slice(1)) if (this.#compareEval(r.eval, best.eval) > 0) best = r;
    const winners = results.filter(r => this.#compareEval(r.eval, best.eval) === 0);

    const share = Math.floor(this.#pot / winners.length);
    for (const w of winners) {
      this.participants[w.seatIndex].player.addFunds(share);
      this.participants[w.seatIndex].setPayoutTotal(share);
    }

    this._addDomainEvent("poker:showdown", { winners, pot: this.#pot, share, gameState: this.toJSON() });

    this._setStatus(SESSION_STATES.FINISHED);
    this._addDomainEvent("game:finished", { gameState: this.toJSON() });
  }

  #compareEval(a, b) {
    if (a.category !== b.category) return a.category - b.category;
    const len = Math.max(a.kickers.length, b.kickers.length);
    for (let i = 0; i < len; i++) {
      const da = a.kickers[i] ?? 0;
      const db = b.kickers[i] ?? 0;
      if (da !== db) return da - db;
    }
    return 0;
  }

  #isBettingRoundComplete() {
    const alive = this.#activePlayersIndexes();
    const allMatched = alive.every(idx => {
      const p = this.participants[idx];
      if (p.allIn) return true;
      return p.committedThisRound === this.#currentBet;
    });

    if(!allMatched) return false;

    const next = this.#nextIndex(this.#activeSeatIndex, alive);
    if(this.#currentBet === 0) {
      return next === this.#firstToActIndex;
    }

    if(!alive.includes(this.#lastAggressor)) {
      return next === this.#firstToActIndex;
    }

    return next === this.#lastAggressor;
  }

  #postBlind(idx, amount, label) {
    const p = this.participants[idx];
    const committed = p.commit(amount);
    this.#pot += committed;
    this._addDomainEvent("poker:blindPosted", { seatIndex: idx, type: label, amount: committed, participantState: p.toJSON(), gameState: this.toJSON() });
  }

  #seatedIndexes() {
    return this.participants.map((p, i) => (p ? i : null)).filter(x => x !== null);
  }

  #activePlayersIndexes() {
    return this.participants.map((p, i) => (p && !p.folded ? i : null)).filter(x => x !== null);
  }

  #nextIndex(from, eligible) {
    if (!eligible.length) return -1;
    const set = new Set(eligible);
    let i = from;
    for (let step = 0; step < this.maxSeats; step++) {
      i = (i + 1 + this.maxSeats) % this.maxSeats;
      if (set.has(i)) return i;
    }
    return eligible[0];
  }

  #orderFrom(start, eligible) {
    const set = new Set(eligible);
    const order = [];
    let i = start;
    for (let step = 0; step < this.maxSeats; step++) {
      if (set.has(i)) order.push(i);
      i = (i + 1) % this.maxSeats;
    }
    return order;
  }

  // ----------------------------
  // Serialización con ocultación por espectador
  // ----------------------------
  toJSON({ viewerSeatIndex = null } = {}) {
    const base = super.toJSON();

    const hideOthers =
      this.status === SESSION_STATES.ACTIVE && this.#phase !== "SHOWDOWN";

    const participantsPublic = this.participants.map((p, idx) => {
      if (!p) return null;
      const hideHoleCards = hideOthers && viewerSeatIndex !== idx;
      return p.toJSON({ hideHoleCards });
    });

    return {
      ...base,
      phase: this.#phase,
      pot: this.#pot,
      community: this.community,
      dealerIndex: this.#dealerIndex,
      sbIndex: this.#sbIndex,
      bbIndex: this.#bbIndex,
      activeSeatIndex: this.#activeSeatIndex,
      currentBet: this.#currentBet,
      shoe: this.#shoe.toJSON(),
      participants: participantsPublic,
    };
  }

  toInternalState() {
    const base = super.toInternalState();
    return {
      ...base,
      phase: this.#phase,
      pot: this.#pot,
      community: this.#community,
      dealerIndex: this.#dealerIndex,
      sbIndex: this.#sbIndex,
      bbIndex: this.#bbIndex,
      activeSeatIndex: this.#activeSeatIndex,
      currentBet: this.#currentBet,
      shoe: this.#shoe.toInternalState(),
      participants: this.participants.map(p => (p ? p.toInternalState() : null)),
      rulesConfig: this.rules.config,
    };
  }

  static fromInternalState(data) {
    if (!data || !data.sessionId) throw new Error("Datos inválidos para hidratar TexasHoldemTable.");

    const rules = new TexasHoldemRules(data.rulesConfig || {});
    const table = new TexasHoldemTable({
      sessionId: data.sessionId,
      gameId: data.gameId,
      minBet: data.minBet,
      maxBet: data.maxBet,
      maxSeats: data.maxSeats,
      status: data.status,
      rules,
    });

    table.#phase = data.phase ?? "WAITING";
    table.#pot = Number(data.pot ?? 0);
    table.#community = Array.isArray(data.community) ? data.community.map(c => ({ ...c })) : [];
    table.#dealerIndex = Number(data.dealerIndex ?? -1);
    table.#sbIndex = Number(data.sbIndex ?? -1);
    table.#bbIndex = Number(data.bbIndex ?? -1);
    table.#activeSeatIndex = Number(data.activeSeatIndex ?? -1);
    table.#currentBet = Number(data.currentBet ?? 0);

    table.#shoe = Shoe.fromInternalState(data.shoe);

    const hydratedParticipants = (data.participants || []).map(p =>
      p === null ? null : TexasHoldemParticipant.fromInternalState(p)
    );
    table._setParticipants(hydratedParticipants);

    return table;
  }
}

module.exports = TexasHoldemTable;