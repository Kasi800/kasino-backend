/**
 * @file blackjackParticipant.test.js
 * @description Tests unitarios de {@link BlackjackParticipant}.
 */

const Player = require("../../Player");
const BlackjackParticipant = require("../../BlackjackParticipant");
const BlackjackRules = require("../../BlackjackRules");
const Card = require("../../Card");

describe("BlackjackParticipant", () => {
  test("placeInitialBet: deduce fondos y crea 1 mano con apuesta", () => {
    const p = new Player(1, "u", 100);
    const participant = new BlackjackParticipant(p);

    participant.placeInitialBet(10);
    expect(p.balance).toBe(90);
    expect(participant.handsData.length).toBe(1);
    expect(participant.handsData[0].bet).toBe(10);
  });

  test("hit: añade carta y reevalúa; si termina, avanza de mano", () => {
    const rules = new BlackjackRules();
    const p = new Player(1, "u", 100);
    const participant = new BlackjackParticipant(p);

    participant.placeInitialBet(10);

    // Forzamos una mano alta: 10 + 9 y luego hit con 5 => bust
    participant.handsData[0].hand.addCard(new Card("10", "♠"));
    participant.handsData[0].hand.addCard(new Card("9", "♦"));
    participant.handsData[0].hand.updateEvaluation(rules, { context: { handsCount: 1, isFromSplit: false } });

    participant.hit(new Card("5", "♥"), rules);
    expect(participant.handsData[0].hand.isBust).toBe(true);
    expect(participant.isFinished).toBe(true);
  });

  test("doubleDown: duplica apuesta, deduce fondos y obliga a plantarse", () => {
    const rules = new BlackjackRules({ allowDoubleAfterSplit: true });
    const p = new Player(1, "u", 100);
    const participant = new BlackjackParticipant(p);
    participant.placeInitialBet(10);

    // Añadimos 2 cartas para habilitar double (la regla exige length === 2). [5](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackRules.js?web=1)
    participant.handsData[0].hand.addCard(new Card("5", "♠"));
    participant.handsData[0].hand.addCard(new Card("6", "♦"));
    participant.handsData[0].hand.updateEvaluation(rules, { context: { handsCount: 1, isFromSplit: false } });

    participant.doubleDown(new Card("10", "♥"), rules);

    // Apuesta duplicada y saldo reducido
    expect(participant.handsData[0].bet).toBe(20);
    expect(p.balance).toBe(80);
    expect(participant.handsData[0].hand.isFinished).toBe(true);
  });

  test("split: requiere par y crea 2 manos; deduce apuesta adicional", () => {
    const rules = new BlackjackRules({ maxSplits: 3 });
    const p = new Player(1, "u", 100);
    const participant = new BlackjackParticipant(p);
    participant.placeInitialBet(10);

    participant.handsData[0].hand.addCard(new Card("8", "♠"));
    participant.handsData[0].hand.addCard(new Card("8", "♦"));
    participant.handsData[0].hand.updateEvaluation(rules, { context: { handsCount: 1, isFromSplit: false } });

    participant.split(rules);

    expect(participant.handsData.length).toBe(2);
    expect(p.balance).toBe(80); // 10 inicial + 10 extra
    expect(participant.handsData[0].bet).toBe(10);
    expect(participant.handsData[1].bet).toBe(10);
  });

  test("surrender: marca rendida si canSurrender está permitido", () => {
    const rules = new BlackjackRules({ allowSurrender: true });
    const p = new Player(1, "u", 100);
    const participant = new BlackjackParticipant(p);
    participant.placeInitialBet(10);

    participant.handsData[0].hand.addCard(new Card("9", "♠"));
    participant.handsData[0].hand.addCard(new Card("7", "♦"));
    participant.handsData[0].hand.updateEvaluation(rules, { context: { handsCount: 1, isFromSplit: false } });

    participant.surrender();
    expect(participant.handsData[0].hand.isSurrendered).toBe(true);
    expect(participant.isFinished).toBe(true);
  });
});