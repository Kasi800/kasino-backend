/**
 * @file blackjackHand.test.js
 * @description Tests unitarios de {@link BlackjackHand}.
 */

const BlackjackHand = require("../../BlackjackHand");
const BlackjackRules = require("../../BlackjackRules");
const Card = require("../../Card");

describe("BlackjackHand", () => {
  test("updateEvaluation rellena score/isSoft/isBust/isBlackjack y flags canSplit/canDouble/canSurrender", () => {
    const rules = new BlackjackRules({ allowSurrender: true, allowDoubleAfterSplit: true, maxSplits: 3 });
    const hand = new BlackjackHand([new Card("8", "♠"), new Card("8", "♦")]);

    hand.updateEvaluation(rules, { context: { handsCount: 1, isFromSplit: false } });

    expect(hand.score).toBe(16);
    expect(hand.canSplit).toBe(true); // mismas cartas y 2 cartas [5](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackRules.js?web=1)
    expect(hand.canDouble).toBe(true); // 2 cartas [5](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackRules.js?web=1)
    expect(hand.canSurrender).toBe(true); // 2 cartas + allowSurrender [5](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackRules.js?web=1)
  });

  test("stand marca la mano como finalizada (si no estaba finalizada)", () => {
    const rules = new BlackjackRules();
    const hand = new BlackjackHand([new Card("9", "♠"), new Card("7", "♦")]);
    hand.updateEvaluation(rules);
    expect(hand.isFinished).toBe(false);

    hand.stand();
    expect(hand.isFinished).toBe(true);
  });

  test("surrender requiere canSurrender", () => {
    const rules = new BlackjackRules({ allowSurrender: false });
    const hand = new BlackjackHand([new Card("9", "♠"), new Card("7", "♦")]);
    hand.updateEvaluation(rules);

    expect(hand.canSurrender).toBe(false);
    expect(() => hand.surrender()).toThrow();
  });

  test("toJSON: hideHoleCard requiere rules y oculta segunda carta", () => {
    const rules = new BlackjackRules();
    const hand = new BlackjackHand([new Card("A", "♠"), new Card("K", "♦")]);
    hand.updateEvaluation(rules);

    expect(() => hand.toJSON({ hideHoleCard: true, rules: null })).toThrow();

    const json = hand.toJSON({ hideHoleCard: true, rules });
    expect(json.cards[1]).toEqual({ value: "HIDDEN", suit: "HIDDEN", isHidden: true });
  });
});