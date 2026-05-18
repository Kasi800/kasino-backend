// backend/games/TexasHoldemRules.js
/**
 * @class TexasHoldemRules
 * @description Reglas y evaluación de manos para Texas Hold'em (MVP).
 */
class TexasHoldemRules {
  #config;

  constructor(config = {}) {
    this.#config = {
      smallBlind: Number(config.smallBlind ?? 5),
      bigBlind: Number(config.bigBlind ?? 10),
      minPlayers: Number(config.minPlayers ?? 2),
      maxPlayers: Number(config.maxPlayers ?? 6),
      ...config,
    };
  }

  get config() { return { ...this.#config }; }
  get smallBlind() { return this.#config.smallBlind; }
  get bigBlind() { return this.#config.bigBlind; }

  // -----------------------------
  // Evaluación de manos (MVP)
  // -----------------------------
  static #RANK_MAP = new Map([
    ["2",2],["3",3],["4",4],["5",5],["6",6],["7",7],["8",8],["9",9],
    ["10",10],["J",11],["Q",12],["K",13],["A",14],
  ]);

  static cardRank(card) {
    return TexasHoldemRules.#RANK_MAP.get(card?.value) ?? 0;
  }

  /**
   * @param {Array<{value:string,suit:string}>} cards7
   * @returns {{category:number, kickers:number[], label:string}}
   */
  evaluate7(cards7) {
    if (!Array.isArray(cards7) || cards7.length < 5) {
      throw new Error("evaluate7 requiere al menos 5 cartas.");
    }

    const combos = combinations(cards7, 5);
    let best = null;
    for (const c5 of combos) {
      const ev = evaluate5(c5);
      if (!best || compareEval(ev, best) > 0) best = ev;
    }
    return best;

    function combinations(arr, k) {
      const res = [];
      const n = arr.length;
      const idx = Array.from({ length: k }, (_, i) => i);
      while (true) {
        res.push(idx.map(i => arr[i]));
        let i = k - 1;
        while (i >= 0 && idx[i] === i + n - k) i--;
        if (i < 0) break;
        idx[i]++;
        for (let j = i + 1; j < k; j++) idx[j] = idx[j - 1] + 1;
      }
      return res;
    }

    function evaluate5(cards) {
      const ranks = cards.map(TexasHoldemRules.cardRank).sort((a,b)=>b-a);
      const suits = cards.map(c => c.suit);
      const isFlush = suits.every(s => s === suits[0]);

      const counts = new Map();
      for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
      const groups = Array.from(counts.entries())
        .map(([r,c]) => ({ r, c }))
        .sort((a,b) => (b.c - a.c) || (b.r - a.r));

      const uniq = Array.from(new Set(ranks)).sort((a,b)=>b-a);
      let isStraight = false;
      let straightHigh = 0;
      if (uniq.length === 5 && uniq[0] - uniq[4] === 4) {
        isStraight = true; straightHigh = uniq[0];
      } else if (uniq.toString() === "14,5,4,3,2") {
        isStraight = true; straightHigh = 5;
      }

      if (isFlush && isStraight) return { category: 8, kickers: [straightHigh], label: "straight_flush" };
      if (groups[0].c === 4) return { category: 7, kickers: [groups[0].r, groups[1].r], label: "four_kind" };
      if (groups[0].c === 3 && groups[1].c === 2) return { category: 6, kickers: [groups[0].r, groups[1].r], label: "full_house" };
      if (isFlush) return { category: 5, kickers: ranks, label: "flush" };
      if (isStraight) return { category: 4, kickers: [straightHigh], label: "straight" };
      if (groups[0].c === 3) {
        const kick = groups.slice(1).map(g => g.r).sort((a,b)=>b-a);
        return { category: 3, kickers: [groups[0].r, ...kick], label: "three_kind" };
      }
      if (groups[0].c === 2 && groups[1].c === 2) {
        const p1 = Math.max(groups[0].r, groups[1].r);
        const p2 = Math.min(groups[0].r, groups[1].r);
        return { category: 2, kickers: [p1, p2, groups[2].r], label: "two_pair" };
      }
      if (groups[0].c === 2) {
        const kick = groups.slice(1).map(g => g.r).sort((a,b)=>b-a);
        return { category: 1, kickers: [groups[0].r, ...kick], label: "one_pair" };
      }
      return { category: 0, kickers: ranks, label: "high_card" };
    }

    function compareEval(a, b) {
      if (a.category !== b.category) return a.category - b.category;
      const len = Math.max(a.kickers.length, b.kickers.length);
      for (let i = 0; i < len; i++) {
        const da = a.kickers[i] ?? 0;
        const db = b.kickers[i] ?? 0;
        if (da !== db) return da - db;
      }
      return 0;
    }
  }
}

module.exports = TexasHoldemRules;
