// backend/games/TexasHoldemParticipant.js
const Player = require("./Player");
const TexasHoldemHand = require("./TexasHoldemHand");

class TexasHoldemParticipant {
  #player;
  #holeHand;
  #folded = false;
  #allIn = false;

  #committedThisRound = 0;
  #committedTotal = 0;
  #payoutTotal = 0;
  #lastAction = null;

  #pendingIntent = null; // "CALL" | "BET" | "RAISE" | null

  constructor(player) {
    if (!(player instanceof Player)) throw new TypeError("Se requiere Player válido.");
    this.#player = player;
    this.#holeHand = new TexasHoldemHand();
  }

  get player() { return this.#player; }
  get holeHand() { return this.#holeHand; }
  get folded() { return this.#folded; }
  get allIn() { return this.#allIn; }
  get committedThisRound() { return this.#committedThisRound; }
  get committedTotal() { return this.#committedTotal; }
  get payoutTotal() { return this.#payoutTotal; }
  get lastAction() { return this.#lastAction; }
  get pendingIntent() { return this.#pendingIntent; }

  setPayoutTotal(amount) {
    const a = Number(amount);
    if (isNaN(a) || a < 0) return;
    this.#payoutTotal = a;
  }

  resetForNewHand() {
    this.#holeHand = new TexasHoldemHand();
    this.#folded = false;
    this.#allIn = false;
    this.#committedThisRound = 0;
    this.#committedTotal = 0;
    this.#lastAction = null;
    this.#pendingIntent = null;
  }

  setHoleCards(card1, card2) {
    this.#holeHand = new TexasHoldemHand([card1, card2]);
  }

  resetBettingRound() {
    this.#committedThisRound = 0;
    this.#lastAction = null;
    this.#pendingIntent = null;
  }

  setPendingIntent(intent) { this.#pendingIntent = intent; }
  clearPendingIntent() { this.#pendingIntent = null; }

  fold() { this.#folded = true; this.#lastAction = "FOLD"; this.clearPendingIntent(); }
  check() { this.#lastAction = "CHECK"; this.clearPendingIntent(); }
  callIntent() { this.#lastAction = "CALL"; this.setPendingIntent("CALL"); }
  betIntent() { this.#lastAction = "BET"; this.setPendingIntent("BET"); }
  raiseIntent() { this.#lastAction = "RAISE"; this.setPendingIntent("RAISE"); }

  commit(amount) {
    const a = Number(amount);
    if (isNaN(a) || a <= 0) return 0;

    const available = this.#player.balance;
    const toCommit = Math.min(a, available);

    if (toCommit > 0) {
      this.#player.deductFunds(toCommit);
      this.#committedThisRound += toCommit;
      this.#committedTotal += toCommit;
      if (toCommit === available) this.#allIn = true;
    }
    return toCommit;
  }

  toJSON({ hideHoleCards = false } = {}) {
    return {
      player: this.#player.toJSON(),
      holeHand: this.#holeHand.toJSON({ hideCards: hideHoleCards }),
      folded: this.#folded,
      allIn: this.#allIn,
      committedThisRound: this.#committedThisRound,
      committedTotal: this.#committedTotal,
      lastAction: this.#lastAction,
      pendingIntent: this.#pendingIntent,
      payoutTotal: this.#payoutTotal,
    };
  }

  toInternalState() {
    return {
      player: this.#player.toInternalState(),
      holeHand: this.#holeHand.toInternalState(),
      folded: this.#folded,
      allIn: this.#allIn,
      committedThisRound: this.#committedThisRound,
      committedTotal: this.#committedTotal,
      lastAction: this.#lastAction,
      pendingIntent: this.#pendingIntent,
      payoutTotal: this.#payoutTotal,
    };
  }

  static fromInternalState(data) {
    if (!data || !data.player || !data.holeHand) {
      throw new Error("Datos inválidos para hidratar TexasHoldemParticipant.");
    }
    const p = new TexasHoldemParticipant(Player.fromInternalState(data.player));
    p.#holeHand = TexasHoldemHand.fromInternalState(data.holeHand);
    p.#folded = Boolean(data.folded);
    p.#allIn = Boolean(data.allIn);
    p.#committedThisRound = Number(data.committedThisRound ?? 0);
    p.#committedTotal = Number(data.committedTotal ?? 0);
    p.#lastAction = data.lastAction ?? null;
    p.#pendingIntent = data.pendingIntent ?? null;
    p.#payoutTotal = Number(data.payoutTotal ?? 0);
    return p;
  }
}

module.exports = TexasHoldemParticipant;