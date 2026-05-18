/**
 * ws/tableManager.js
 * Carga/crea/persistencia del estado en game_sessions.table_state (JSON).
 */
const { game_sessions, games } = require("../models/index.js");
const { getEngine } = require("./engineRegistry.js");
const { getTableState, setTableState } = require("./tableStateStoreRedis.js");

/**
 * Carga o crea el engine + la instancia de juego para una sessionId.
 * Devuelve { engine, instance, session, game }.
 */
async function loadOrCreateSessionRuntime(sessionId) {
  const sid = String(sessionId);

  const session = await game_sessions.findByPk(sid);
  if (!session) {
    const err = new Error("Game session not found");
    err.code = "NOT_FOUND";
    throw err;
  }

  const game = await games.findByPk(session.game_id);
  if (!game) {
    const err = new Error("Game not found");
    err.code = "NOT_FOUND";
    throw err;
  }

  const engine = getEngine(game);
  if (!engine) {
    const err = new Error(`No engine registered for game: ${game.name}`);
    err.code = "NOT_FOUND";
    throw err;
  }

  //Intentar cargar estado desde redis
  const redisState = await getTableState(sid);
  if (redisState) {
    const instance = engine.fromInternalState(redisState, { session, game });
    return { engine, instance, session, game };
  }

  // Si hay estado persistido, hidratar
  if (session.table_state) {
    const instance = engine.fromInternalState(session.table_state, { session, game });
    await setTableState(sid, session.table_state);
    return { engine, instance, session, game };
  }

  // Si no hay estado, crear uno nuevo con config/min/max
  const instance = engine.createNew({
    sessionId: Number(session.id),
    gameId: Number(session.game_id),
    minBet: Number(game.min_bet),
    maxBet: Number(game.max_bet),
    rulesConfig: game.config || {},
  });
  const initialState = engine.toInternalState(instance);

  // Persistir estado inicial
  await game_sessions.update(
    { table_state: initialState },
    { where: { id: session.id } }
  );
  
  // Guardar también en Redis
  await setTableState(sid, initialState);

  return { engine, instance, session, game };
}

async function persistSessionRuntime(sessionId, engine, instance, options = {}) {
  const sid = String(sessionId);
  const state = engine.toInternalState(instance);

  // 1) Siempre: Redis (estado vivo)
  await setTableState(sid, state);

  // 2) MySQL solo en “momentos”:
  //    - si el caller lo solicita explícitamente (persistToMySQL)
  //    - o si viene dentro de una transacción (transaction) como en persistenceMoments
  const { persistToMySQL = false, ...sequelizeOptions } = options || {};
  const mustWriteMySQL = persistToMySQL || Boolean(sequelizeOptions.transaction);

  if (!mustWriteMySQL) return;

  await game_sessions.update(
    { table_state: state },
    { where: { id: sessionId }, ...sequelizeOptions }
  );
}

module.exports = { loadOrCreateSessionRuntime, persistSessionRuntime };