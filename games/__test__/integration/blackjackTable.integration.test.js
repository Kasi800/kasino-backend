/**
 * @file blackjackTable.integration.test.js
 * @description Tests de integración de una sesión básica con {@link BlackjackTable}.
 *
 * @remarks
 * Este archivo prueba el flujo “de mesa” usando únicamente API pública:
 * addParticipant, placeBet, startRound, executePlayerAction y pullEvents. [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)[2](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/GameTable.js?web=1)
 */

const { makeDeterministicShoe, makePlayer, makeParticipant, makeTable, C } =
  require("../helpers/blackjackTestUtils");

const { SESSION_STATES } = require("../../GameTable");

describe("BlackjackTable (integración)", () => {
  test("flujo básico: join -> bet -> startRound emite eventos y activa turno", () => {
    // Secuencia de robo deseada:
    // Reparto inicial (2 rondas):
    //  - Jugador0 carta1, jugador1 carta1, dealer carta1
    //  - Jugador0 carta2, jugador1 carta2, dealer carta2 (hole)
    //
    // Recordatorio: Shoe.draw() usa pop(), por tanto el helper invierte el array. [6](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/Shoe.js?web=1)
    const shoe = makeDeterministicShoe([
      C("10", "♠"), // P0
      C("9", "♦"),  // P1
      C("6", "♣"),  // Dealer upcard
      C("7", "♠"),  // P0
      C("8", "♦"),  // P1
      C("K", "♥")   // Dealer hole
    ]);

    const table = makeTable({ shoe, minBet: 1, maxBet: 500, maxSeats: 2 });

    const p0 = makePlayer(1, "p0", 100);
    const p1 = makePlayer(2, "p1", 100);

    table.addParticipant(makeParticipant(p0), 0);
    table.addParticipant(makeParticipant(p1), 1);

    // Extraer eventos de join
    let events = table.pullEvents();
    expect(events.some(e => e.type === "player:joined")).toBe(true); // join emite evento [2](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/GameTable.js?web=1)

    table.placeBet(0, 10);
    table.placeBet(1, 10);

    table.startRound();
    events = table.pullEvents();

    // Estado de sesión pasa a ACTIVE en startRound [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)
    expect(table.status).toBe(SESSION_STATES.ACTIVE);

    // Debe existir game:started
    expect(events.some(e => e.type === "game:started")).toBe(true);

    // Debe haber card:dealt para jugadores y dealer
    expect(events.filter(e => e.type === "card:dealt").length).toBeGreaterThanOrEqual(1);

    // Tras startRound se selecciona el primer turno (turn:changed) [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)
    expect(events.some(e => e.type === "turn:changed")).toBe(true);

    // Dealer tiene 2 cartas internamente (una será oculta en el evento) [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)[4](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackHand.js?web=1)
    expect(table.dealerHand.cards.length).toBe(2);
  });

  test("executePlayerAction: emite player:actionResolved y valida turno", () => {
    const shoe = makeDeterministicShoe([
      C("10", "♠"), C("9", "♦"), C("6", "♣"),
      C("7", "♠"), C("8", "♦"), C("K", "♥"),
      // Carta adicional para un hit
      C("2", "♣")
    ]);

    const table = makeTable({ shoe, minBet: 1, maxBet: 500, maxSeats: 1 });

    const p0 = makePlayer(1, "p0", 100);
    table.addParticipant(makeParticipant(p0), 0);
    table.pullEvents();

    table.placeBet(0, 10);
    table.startRound();
    table.pullEvents();

    // Acción del jugador (en su turno)
    table.executePlayerAction(0, "hit");
    const events = table.pullEvents();

    // Existe player:actionResolved según implementación. [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)
    expect(events.some(e => e.type === "player:actionResolved")).toBe(true);

    // Intentar jugar con seatIndex incorrecto debe fallar “No es tu turno.” si activeSeatIndex no coincide. [1](https://myoffice.accenture.com/personal/p_plazuelo_jimenez_accenture_com/Documents/Desktop/proyecto_clase/games/BlackjackTable.js?web=1)
    expect(() => table.executePlayerAction(999, "hit")).toThrow();
  });
});