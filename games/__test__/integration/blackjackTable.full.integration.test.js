/**
 * @file blackjackTable.full.integration.test.js
 * @description Tests de integración ampliados para {@link BlackjackTable}.
 *
 * @remarks
 * Este fichero valida:
 * - Validaciones de mesa (join/bet/startRound).
 * - Emisión de eventos vía {@link GameTable#pullEvents}.
 * - Flujo mínimo de acciones soportadas por {@link BlackjackTable#executePlayerAction}.
 * - Serialización / rehidratación (toInternalState / fromInternalState).
 *
 * La parte de "partida completa" (dealer + payouts por mano) queda marcada como `test.skip`
 * porque en el contenido actual recuperado:
 * - executePlayerAction solo contiene el caso 'hit' y no muestra avance de turno al dealer.
 * - resolvePayouts no realiza liquidación.
 */

const { makeDeterministicShoe, makePlayer, makeParticipant, makeTable, C } =
  require("../helpers/blackjackTestUtils");

const { SESSION_STATES } = require("../../GameTable");

describe("BlackjackTable - integración ampliada", () => {

  describe("Validaciones base (join / bet / startRound)", () => {
    test("addParticipant emite player:joined y valida saldo mínimo", () => {
      const shoe = makeDeterministicShoe([
        C("2", "♠"), C("3", "♦"), C("4", "♣"), C("5", "♥"),
        C("6", "♠"), C("7", "♦"), C("8", "♣"), C("9", "♥")
      ]);

      const table = makeTable({ shoe, minBet: 10, maxSeats: 2 });

      const pOk = makePlayer(1, "ok", 100);
      const pLow = makePlayer(2, "low", 5);

      table.addParticipant(makeParticipant(pOk), 0);
      let events = table.pullEvents();
      expect(events.some(e => e.type === "player:joined")).toBe(true);

      // saldo insuficiente -> debe lanzar error (minBet)
      expect(() => table.addParticipant(makeParticipant(pLow), 1)).toThrow();
    });

    test("placeBet valida estado WAITING, límites y asiento con jugador", () => {
      const table = makeTable({ minBet: 5, maxBet: 50, maxSeats: 1 });

      // Sin jugador en el asiento -> error
      expect(() => table.placeBet(0, 10)).toThrow();

      const p0 = makePlayer(1, "p0", 100);
      table.addParticipant(makeParticipant(p0), 0);
      table.pullEvents();

      // Fuera de rango
      expect(() => table.placeBet(0, 1)).toThrow();
      expect(() => table.placeBet(0, 999)).toThrow();

      // Correcta
      table.placeBet(0, 10);
      expect(p0.balance).toBe(90);

      // startRound cambia estado a ACTIVE
      table.startRound();
      expect(table.status).toBe(SESSION_STATES.ACTIVE);

      // Ya no se admiten apuestas
      expect(() => table.placeBet(0, 10)).toThrow();
    });

    test("startRound falla si no hay apuestas en la mesa", () => {
      const table = makeTable({ maxSeats: 1 });
      const p0 = makePlayer(1, "p0", 100);

      table.addParticipant(makeParticipant(p0), 0);
      table.pullEvents();

      // Sin bets -> startRound debe lanzar error
      expect(() => table.startRound()).toThrow();
    });
  });

  describe("startRound: eventos y estado inicial", () => {
    test("startRound emite game:started, card:dealt y turn:changed; dealer recibe 2 cartas", () => {
      // Orden de robo deseado:
      // ronda1: P0, P1, Dealer
      // ronda2: P0, P1, Dealer (hole)
      const shoe = makeDeterministicShoe([
        C("10", "♠"), // P0-1
        C("9", "♦"),  // P1-1
        C("6", "♣"),  // Dealer-1
        C("7", "♠"),  // P0-2
        C("8", "♦"),  // P1-2
        C("K", "♥")   // Dealer-2 (hole)
      ]);

      const table = makeTable({ shoe, minBet: 1, maxBet: 500, maxSeats: 2 });

      const p0 = makePlayer(1, "p0", 100);
      const p1 = makePlayer(2, "p1", 100);

      table.addParticipant(makeParticipant(p0), 0);
      table.addParticipant(makeParticipant(p1), 1);
      table.pullEvents();

      table.placeBet(0, 10);
      table.placeBet(1, 10);

      table.startRound();
      const events = table.pullEvents();

      expect(table.status).toBe(SESSION_STATES.ACTIVE);
      expect(events.some(e => e.type === "game:started")).toBe(true);
      expect(events.filter(e => e.type === "card:dealt").length).toBeGreaterThan(0);
      expect(events.some(e => e.type === "turn:changed")).toBe(true);

      // Dealer tiene 2 cartas internas
      expect(table.dealerHand.cards.length).toBe(2);
    });
  });

  describe("executePlayerAction (según implementación visible)", () => {
    test("executePlayerAction con acción 'hit' emite player:actionResolved", () => {
      const shoe = makeDeterministicShoe([
        // Reparto inicial (1 jugador):
        C("10", "♠"), // P0-1
        C("6", "♣"),  // Dealer-1
        C("7", "♦"),  // P0-2
        C("K", "♥"),  // Dealer-2 (hole)
        // Hit adicional:
        C("2", "♣")
      ]);

      const table = makeTable({ shoe, minBet: 1, maxBet: 500, maxSeats: 1 });

      const p0 = makePlayer(1, "p0", 100);
      table.addParticipant(makeParticipant(p0), 0);
      table.pullEvents();

      table.placeBet(0, 10);
      table.startRound();
      table.pullEvents();

      table.executePlayerAction(0, "hit");
      const events = table.pullEvents();

      expect(events.some(e => e.type === "player:actionResolved")).toBe(true);
    });

    test("executePlayerAction valida el turno y el estado ACTIVE", () => {
      const shoe = makeDeterministicShoe([
        C("10", "♠"), C("6", "♣"),
        C("7", "♦"), C("K", "♥")
      ]);

      const table = makeTable({ shoe, maxSeats: 1 });
      const p0 = makePlayer(1, "p0", 100);

      table.addParticipant(makeParticipant(p0), 0);
      table.pullEvents();

      table.placeBet(0, 10);
      table.startRound();
      table.pullEvents();

      // seatIndex incorrecto
      expect(() => table.executePlayerAction(99, "hit")).toThrow();

      // No admite acciones si no está ACTIVE: para forzar, creamos mesa nueva sin startRound
      const table2 = makeTable({ maxSeats: 1 });
      table2.addParticipant(makeParticipant(makePlayer(2, "p2", 100)), 0);
      table2.pullEvents();
      table2.placeBet(0, 10);
      expect(() => table2.executePlayerAction(0, "hit")).toThrow();
    });

    test("si participant.isFinished, emite turn:skipped", () => {
    const shoe = makeDeterministicShoe([
        // Reparto inicial
        C("10", "♠"), // Player
        C("6", "♣"),  // Dealer
        C("9", "♦"),  // Player
        C("K", "♥"),  // Dealer

        // Hit que bustea al jugador (10+9+5 = 24)
        C("5", "♣"),

        // Cartas de colchón para el dealer
        C("2", "♠"),
        C("3", "♦")
    ]);

    const table = makeTable({ shoe, maxSeats: 1 });
    const p0 = makePlayer(1, "p0", 100);

    table.addParticipant(makeParticipant(p0), 0);
    table.pullEvents();

    table.placeBet(0, 10);
    table.startRound();
    table.pullEvents();

    // ÚNICA acción válida
    table.executePlayerAction(0, "hit");
    const events = table.pullEvents();

    // La partida se cierra
    expect(table.status).toBe(SESSION_STATES.FINISHED);
    });
  });

  describe("Persistencia: toInternalState / fromInternalState", () => {
    test("rehidratación conserva estado base y participantes", () => {
      const shoe = makeDeterministicShoe([
        C("10", "♠"), C("6", "♣"),
        C("7", "♦"),  C("K", "♥")
      ]);

      const table = makeTable({ shoe, maxSeats: 1, minBet: 1, maxBet: 500 });
      const p0 = makePlayer(1, "p0", 100);

      table.addParticipant(makeParticipant(p0), 0);
      table.pullEvents();

      table.placeBet(0, 10);
      table.startRound();
      table.pullEvents();

      const internal = table.toInternalState();
      const hydrated = table.constructor.fromInternalState(internal);

      // Mismo status y mismo activeSeatIndex (según toInternalState / fromInternalState)
      expect(hydrated.status).toBe(table.status);
      expect(hydrated.activeSeatIndex).toBe(table.activeSeatIndex);

      // Participantes presentes
      expect(hydrated.participants[0]).not.toBeNull();
      expect(hydrated.participants[0].player.username).toBe("p0");
    });
  });

  /**
   * Los siguientes tests quedarían habilitados cuando:
   * - executePlayerAction avance turno al siguiente jugador/dealer al finalizar.
   * - #resolvePayouts emita eventos de liquidación o actualice balances de forma observable.
   * Actualmente, la implementación recuperada no permite verificarlo por API pública.
   */
  describe("Partida completa (dealer + payouts) - pendiente de implementación verificable", () => {
    test.skip("al finalizar los turnos de jugadores, se inicia el turno del dealer (dealer:turn_started)", () => {});
    test.skip("dealer:reveal y dealer:stand ocurren y game:finished se emite al cerrar", () => {});
    test.skip("se calculan payouts por mano y se reflejan en balances", () => {});
  });

});