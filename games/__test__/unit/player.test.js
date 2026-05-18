/**
 * @file player.test.js
 * @description Tests unitarios de {@link Player}.
 */

const Player = require("../../Player");

describe("Player", () => {
  test("constructor valida id/username y balance inicial no negativo", () => {
    expect(() => new Player(null, "u", 0)).toThrow();
    expect(() => new Player(1, null, 0)).toThrow();
    expect(() => new Player(1, "u", -1)).toThrow();
  });

  test("deductFunds valida importe y fondos", () => {
    const p = new Player(1, "u", 10);
    expect(() => p.deductFunds(0)).toThrow();
    expect(() => p.deductFunds(-5)).toThrow();
    expect(() => p.deductFunds(999)).toThrow();
    p.deductFunds(3);
    expect(p.balance).toBe(7);
  });

  test("addFunds valida importe numérico y positivo", () => {
    const p = new Player(1, "u", 10);
    expect(() => p.addFunds("10")).toThrow();
    expect(() => p.addFunds(NaN)).toThrow();
    expect(() => p.addFunds(0)).toThrow();
    expect(() => p.addFunds(-1)).toThrow();
    p.addFunds(5);
    expect(p.balance).toBe(15);
  });

  test("toJSON y fromInternalState funcionan", () => {
    const p = new Player(7, "alice", 100);
    const json = p.toJSON();
    expect(json).toEqual({ id: 7, username: "alice", balance: 100 });

    const h = Player.fromInternalState(json);
    expect(h.toJSON()).toEqual(json);

    expect(() => Player.fromInternalState({ id: 1 })).toThrow();
  });
});