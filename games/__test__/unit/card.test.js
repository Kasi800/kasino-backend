/**
 * @file card.test.js
 * @description Tests unitarios de {@link Card}.
 */

const Card = require("../../Card");

describe("Card", () => {
  test("constructor valida value y suit (string obligatorios)", () => {
    expect(() => new Card(null, "♠")).toThrow();
    expect(() => new Card("A", null)).toThrow();
    expect(() => new Card(5, "♠")).toThrow();
    expect(() => new Card("A", 123)).toThrow();
  });

  test("toJSON devuelve value y suit", () => {
    const c = new Card("K", "♠");
    expect(c.toJSON()).toEqual({ value: "K", suit: "♠" });
  });

  test("fromInternalState hidrata correctamente y valida", () => {
    const c = Card.fromInternalState({ value: "10", suit: "♥" });
    expect(c.value).toBe("10");
    expect(c.suit).toBe("♥");

    expect(() => Card.fromInternalState({ value: 10, suit: "♥" })).toThrow();
    expect(() => Card.fromInternalState({ value: "10", suit: null })).toThrow();
  });

  test("equals compara cartas por value/suit", () => {
    const a = new Card("A", "♣");
    const b = new Card("A", "♣");
    const c = new Card("A", "♦");

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
    expect(a.equals({ value: "A", suit: "♣" })).toBe(false);
  });
});