/**
 * wsServer.js - WebSocket Gateway
 */
const { WebSocketServer } = require("ws");
const jwt = require("jsonwebtoken");
const { WS_EVENTS } = require("./protocol.js");
const { auth } = require("../config/config.js");

const engineRegistry = require("./engineRegistry.js");
const { get, set, has, del, touch } = require("./sessionStore.js");
const { loadOrCreateSessionRuntime, persistSessionRuntime } = require("./tableManager.js");
const { persistStartRound, persistFinishGame } = require("./persistenceMoments.js");
const { appendGameLogsBulk } = require("./gameLogsRepository.js");
const {game_sessions} = require("../models/index.js");

function createWsServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer });

  // Rooms: sessionId -> Set<WebSocket>
  const rooms = new Map();

  // ---------- helpers ----------
  function safeSend(ws, obj) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
  }

  function ack(ws, requestId, data = null) {
    safeSend(ws, { type: WS_EVENTS.ACK, requestId, ok: true, data });
  }

  function error(ws, requestId, code, message) {
    safeSend(ws, { type: WS_EVENTS.ERROR, requestId, ok: false, code, message });
  }

  function joinRoom(sessionId, ws) {
    const key = String(sessionId);
    if (!rooms.has(key)) rooms.set(key, new Set());
    rooms.get(key).add(ws);
    ws._sessionId = key;
  }

  function leaveRoom(ws) {
    const key = ws._sessionId;
    if (!key) return;
    const set = rooms.get(key);
    if (set) {
      set.delete(ws);
      if (set.size === 0) rooms.delete(key);
    }
    ws._sessionId = null;
    ws._seatIndex = null;
  }

  function broadcastToRoom(sessionId, obj) {
    const key = String(sessionId);
    const set = rooms.get(key);
    if (!set) return;
    const payload = JSON.stringify(obj);
    for (const client of set) {
      if (client.readyState === client.OPEN) client.send(payload);
    }
  }

  function verifyJwt(token) {
    const options = {};
    if (auth && auth.jwtIssuer) options.issuer = auth.jwtIssuer;
    if (auth && auth.jwtAudience) options.audience = auth.jwtAudience;

    const payload = jwt.verify(token, auth.jwtSecret, options);
    return { id: payload.sub, username: payload.username, role: payload.role };
  }

  async function ensureRuntime(sessionId) {
    if (!await has(sessionId)) {
      const runtime = await loadOrCreateSessionRuntime(sessionId);
      await set(sessionId, runtime); // guardar TODO el runtime
    } else {
      await touch(sessionId);
    }
    return await get(sessionId);
  }

  function sendGameStateToRoom(sessionId, runtime , events = []) {
    const key = String(sessionId);
    const set = rooms.get(key);
    if (!set) return;

    for (const client of set) {
      const viewerSeatIndex = client._seatIndex ?? null;

      const gameState =
        runtime.game?.name?.toLowerCase().includes("poker") ||
        runtime.game?.name?.toLowerCase().includes("texas") ||
        runtime.game?.name?.toLowerCase().includes("holdem")
          ? runtime.instance.toJSON({ viewerSeatIndex })
          : runtime.instance.toJSON();

      safeSend(client, {
        type: WS_EVENTS.GAME_STATE,
        ok: true,
        data: { gameState, events },
      });
    }
  }

  // ---------- connection ----------
  wss.on("connection", (ws) => {
    ws.isAlive = true;
    ws.user = null;
    ws._sessionId = null;
    ws._seatIndex = null;

    ws.on("pong", () => (ws.isAlive = true));

    ws.on("message", async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return error(ws, null, "VALIDATION", "JSON inválido");
      }

      const { type, requestId = null, payload = null } = msg || {};
      if (!type) return error(ws, requestId, "VALIDATION", "Falta 'type'");

      // --- AUTH ---
      if (type === WS_EVENTS.AUTH) {
        const token = payload?.token;
        if (!token) return error(ws, requestId, "UNAUTHORIZED", "Falta token en AUTH");
        try {
          ws.user = verifyJwt(token);
          return ack(ws, requestId, { user: ws.user });
        } catch {
          ws.user = null;
          return error(ws, requestId, "UNAUTHORIZED", "Token inválido");
        }
      }

      // Bloquear si no autenticado
      if (!ws.user) return error(ws, requestId, "UNAUTHORIZED", "Debe autenticarse (AUTH) antes de usar el canal");

      // --- SESSION:JOIN ---
      if (type === WS_EVENTS.SESSION_JOIN) {
        const sessionId = payload?.sessionId;
        if (!sessionId) return error(ws, requestId, "VALIDATION", "Falta payload.sessionId");

        let runtime;
        try {
          runtime = await loadOrCreateSessionRuntime(sessionId);
        } catch(err) {
          return error(ws, requestId, err.code, err.message);
        }
        
        if(runtime.session?.status !== "WAITING" && runtime.session?.status !== "ACTIVE") {
          return error(ws, requestId, "CONFLICT", "La mesa no está en estado de espera");
        }
        
        leaveRoom(ws);
        joinRoom(sessionId, ws);
        await set(ws._sessionId, runtime);

        ack(ws, requestId, { sessionId: ws._sessionId });

        sendGameStateToRoom(ws._sessionId, runtime);

        return;
      }

      // --- SESSION:LEAVE ---
      if (type === WS_EVENTS.SESSION_LEAVE) {
        const old = ws._sessionId;
        leaveRoom(ws);
        ack(ws, requestId, { sessionId: old });
        return;
      }

      // --- GAME:SEAT ---
      if (type === WS_EVENTS.GAME_SEAT) {
        const sessionId = ws._sessionId;
        if (!sessionId) return error(ws, requestId, "CONFLICT", "Debe unirse a una sesión (SESSION:JOIN)");

        const { seatIndex } = payload || {};
        if (!Number.isInteger(seatIndex)) return error(ws, requestId, "VALIDATION", "seatIndex debe ser entero");

        const runtime = await ensureRuntime(sessionId);
        const { engine, instance, game } = runtime;
        const session = runtime.session;

        // El gateway delega en el engine.
        const participant = await engine.createParticipant({
          userId: ws.user.id,
          username: ws.user.username,
          isHost: session.dataValues.created_by == ws.user.id
        });

        try {
          engine.seat(instance, participant, seatIndex);
          ws._seatIndex = seatIndex;
          const events = engine.pullEvents(instance);
          const gameState = engine.getState(instance);

          const gameName = String(game?.name || "").toLowerCase();
          const isRoulette = gameName.includes("ruleta");

          if (isRoulette) {
            await persistStartRound({ sessionId, engine, instance });
          }

          await persistSessionRuntime(sessionId, engine, instance);

          sendGameStateToRoom(ws._sessionId, runtime, events);
          return ack(ws, requestId, null);
        } catch (e) {
          return error(ws, requestId, "CONFLICT", e.message);
        }
      }

      // --- GAME:BET ---
      if (type === WS_EVENTS.GAME_BET) {
        const sessionId = ws._sessionId;
        if (!sessionId) return error(ws, requestId, "CONFLICT", "Debe unirse a una sesión (SESSION:JOIN)");

        if (!Number.isInteger(payload.seatIndex)) return error(ws, requestId, "VALIDATION", "seatIndex debe ser entero");

        const runtime = await ensureRuntime(sessionId);
        const { engine, instance } = runtime;

        try {
          engine.bet(instance, payload);
          const events = engine.pullEvents(instance);
          const gameState = engine.getState(instance);

          await persistSessionRuntime(sessionId, engine, instance);

          sendGameStateToRoom(ws._sessionId, runtime, events);
          return ack(ws, requestId, null);
        } catch (e) {
          return error(ws, requestId, "CONFLICT", e.message);
        }
      }

      // --- GAME:START ---
      if (type === WS_EVENTS.GAME_START) {
        const sessionId = ws._sessionId;
        if (!sessionId) return error(ws, requestId, "CONFLICT", "Debe unirse a una sesión (SESSION:JOIN)");

        const runtime = await ensureRuntime(sessionId);
        const { engine, instance, session } = runtime;

        // Regla de sesión: solo el creador puede iniciar la ronda
        if (Number(session.created_by) !== Number(ws.user.id)) {
          return error(ws, requestId, "FORBIDDEN", "Solo el creador de la sesión puede iniciar la ronda");
        }

        try {
          engine.start(instance);

          const events = engine.pullEvents(instance);
          await persistStartRound({sessionId, engine, instance});
          await appendGameLogsBulk(sessionId, events.map(ev => ({ 
            action: ev.type || "DOMAIN_EVENT", 
            data: ev.payload || ev 
          })));

          const gameState = engine.getState(instance);

          const isGameFinished = (gameState, events) => {
            return gameState.status === "FINISHED" || events.some(e => e.type === "game:finished");
          };

          if (isGameFinished(gameState, events)) {
            await persistFinishGame({ sessionId, engine, instance });
          } else {
            await persistSessionRuntime(sessionId, engine, instance);
          }

          sendGameStateToRoom(ws._sessionId, runtime, events);
          return ack(ws, requestId, null);
        } catch (e) {
          return error(ws, requestId, "CONFLICT", e.message);
        }
      }

      // --- GAME:ACTION ---
      if (type === WS_EVENTS.GAME_ACTION) {
        const sessionId = ws._sessionId;
        if (!sessionId) return error(ws, requestId, "CONFLICT", "Debe unirse a una sesión (SESSION:JOIN)");

        if (!await has(sessionId)) {
          const { engine, instance } = await loadOrCreateSessionRuntime(sessionId);
          await set(sessionId, engine, instance);
        } else {
          await touch(sessionId);
        }

        const runtime = await get(sessionId);
        const engine = runtime.engine;
        const instance = runtime.instance;

        try {
          engine.applyAction(instance, payload);

          const events = engine.pullEvents(instance);
          await appendGameLogsBulk(sessionId, events.map(ev => ({ 
            action: ev.type || "DOMAIN_EVENT", 
            data: ev.payload || ev 
          })));
          const gameState = engine.getState(instance);

          const isGameFinished = (gameState, events) => {
            return gameState.status === "FINISHED" || events.some(e => e.type === "game:finished");
          }

          if(isGameFinished(gameState, events)) {
            await persistFinishGame({ sessionId, engine, instance });
          } else {
            await persistSessionRuntime(sessionId, engine, instance);
          }

          sendGameStateToRoom(ws._sessionId, runtime, events);

          return ack(ws, requestId, null);
        } catch (e) {
          return error(ws, requestId, e.code || "CONFLICT", e.message || "Error ejecutando GAME:ACTION");
        }
      }

      // --- SESSION:NEW_ROUND ---
      if (type === WS_EVENTS.SESSION_NEW_ROUND) {
        try {
          const sessionId = ws._sessionId;
          if (!sessionId) return error(ws, requestId, "CONFLICT", "Debe unirse a una sesión (SESSION:JOIN)");

          const { session } = await loadOrCreateSessionRuntime(sessionId);
          if (Number(session.created_by) !== Number(ws.user.id)) {
            return error(ws, requestId, "FORBIDDEN", "Solo el creador de la sesión puede iniciar la ronda");
          }
          
          const newSession = await game_sessions.create({
            game_id: session.dataValues.game_id, 
            created_by: ws.user ? ws.user.id : null,
          });
          

          broadcastToRoom(sessionId, {
            type: WS_EVENTS.SESSION_REDIRECT,
            ok: true,
            data: { newSessionId: newSession.id }
          });

          return ack(ws, requestId, { newSessionId: newSession.id });
        } catch (e) {
          return error(ws, requestId, "INTERNAL", "No se pudo crear la nueva ronda");
        }
      }

      return error(ws, requestId, "VALIDATION", `Evento no soportado: ${type}`);
    });

    ws.on("close", async () => {
      const sessionId = ws._sessionId;
      leaveRoom(ws);
      if (sessionId && rooms.has(sessionId) && rooms.get(sessionId).size === 0) {
        await del(sessionId);
      }
    });
  });

  // ---------- heartbeat ----------
  const interval = setInterval(() => {
    wss.clients.forEach((client) => {
      if (client.isAlive === false) return client.terminate();
      client.isAlive = false;
      client.ping();
    });
  }, 30000);

  wss.on("close", () => clearInterval(interval));

  return { wss, rooms };
}

module.exports = { createWsServer };