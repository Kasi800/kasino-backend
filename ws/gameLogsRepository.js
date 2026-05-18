/**
 * ws/gameLogsRepository.js
 * Inserción de eventos de juego en MongoDB (colección Game_Logs).
 *
 * Cada documento incluye game_session_id + datos de acción (esquema flexible).
 */
const { getMongoDb } = require("../cache/mongoClient.js");

const COLLECTION_NAME = "Game_Logs";

async function appendGameLog({ game_session_id, action, data }) {
  const db = await getMongoDb();
  const col = db.collection(COLLECTION_NAME);

  const doc = {
    game_session_id: String(game_session_id),
    action: String(action),
    data: data ?? {},
    createdAt: new Date(),
  };

  await col.insertOne(doc);
  return true;
}

/**
 * Inserción masiva.
 */
async function appendGameLogsBulk(game_session_id, events = []) {
  if (!Array.isArray(events) || events.length === 0) return true;

  const db = await getMongoDb();
  const col = db.collection(COLLECTION_NAME);

  const docs = events.map((e) => ({
    game_session_id: String(game_session_id),
    action: String(e?.action ?? "DOMAIN_EVENT"),
    data: e?.data ?? e ?? {},
    createdAt: new Date(),
  }));

  await col.insertMany(docs);
  return true;
}


async function getGameLogsBySession(game_session_id, { limit = 5000 } = {}) {
  const db = await getMongoDb();
  const col = db.collection(COLLECTION_NAME);

  return col
    .find({ game_session_id: String(game_session_id) })
    .sort({ createdAt: 1 })
    .limit(Number(limit))
    .toArray();
}

module.exports = {
  appendGameLog,
  appendGameLogsBulk,
  getGameLogsBySession
};