/**
 * @file blackjackRules.test.js
 * @description Tests unitarios de {@link BlackjackRules}.
 */

const BlackjackRules = require("../../BlackjackRules");
const Card = require("../../Card");

describe("BlackjackRules", () => {
  test("evaluateCards: figuras valen 10 y Aces se ajustan (soft/bust)", () => {
    const rules = new BlackjackRules();

    // K + 9 = 19
    let r = rules.evaluateCards([new Card("K", "♠"), new Card("9", "♦")]);
    expect(r.total).toBe(19);
    expect(r.isBust).toBe(false);

    // A + 9 = 20 soft
    r = rules.evaluateCards([new Card("A", "♠"), new Card("9", "♦")]);
    expect(r.total).toBe(20);
    expect(r.isSoft).toBe(true);

    // A + 9 + K = 20 (A cuenta como 1)
    r = rules.evaluateCards([new Card("A", "♠"), new Card("9", "♦"), new Card("K", "♥")]);
    expect(r.total).toBe(20);
    expect(r.isBust).toBe(false);

    // 10 + K + 5 = 25 bust
    r = rules.evaluateCards([new Card("10", "♠"), new Card("K", "♦"), new Card("5", "♥")]);
    expect(r.isBust).toBe(true);
  });

  test("evaluateCards: blackjack es 21 con 2 cartas", () => {
    const rules = new BlackjackRules();
    const r = rules.evaluateCards([new Card("A", "♠"), new Card("K", "♦")]);
    expect(r.total).toBe(21);
    expect(r.isBlackjack).toBe(true);
  });

  test("shouldDealerHit: hit <17 y soft17 depende de config", () => {
    const rulesStandS17 = new BlackjackRules({ dealerStandsOnSoft17: true });
    expect(rulesStandS17.shouldDealerHit(16, false)).toBe(true);
    expect(rulesStandS17.shouldDealerHit(17, true)).toBe(false);

    const rulesHitS17 = new BlackjackRules({ dealerStandsOnSoft17: false });
    expect(rulesHitS17.shouldDealerHit(17, true)).toBe(true);
  });

  test("getPayoutMultiplier devuelve multiplicadores conocidos", () => {
    const rules = new BlackjackRules({ payoutRatio: 1.5 });
    expect(rules.getPayoutMultiplier("blackjack")).toBe(1.5);
    expect(rules.getPayoutMultiplier("win")).toBe(1);
    expect(rules.getPayoutMultiplier("push")).toBe(0);
    expect(rules.getPayoutMultiplier("loss")).toBe(-1);
    expect(rules.getPayoutMultiplier("surrender")).toBe(-0.5);
  });
});