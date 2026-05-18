/**
 * ws/sessionStore.js - Caché en memoria por sessionId
 * Guarda { engine, instance } para evitar re-resolver el motor por acción.
 */
const store = new Map();

const {
  setPresence,
  hasPresence,
  touchPresence,
  delPresence,
} = require("./sessionStoreRedis.js");

async function get(sessionId) {
  return store.get(String(sessionId));
}

async function set(sessionId, runtime) {
  const key = String(sessionId);
  const wrapped = { ...runtime, lastAccessAt: Date.now() };
  store.set(key, wrapped);

  await setPresence(key, { lastAccessAt: wrapped.lastAccessAt });
}

async function touch(sessionId) {
  const key = String(sessionId);
  const v = store.get(key);
  if (v) v.lastAccessAt = Date.now();

  await touchPresence(key);
}

async function del(sessionId) {
  const key = String(sessionId);
  store.delete(key);
  await delPresence(key);
}

async function has(sessionId) {
  const key = String(sessionId);
  if(store.has(key)) return true;
  return hasPresence(key);
}

module.exports = { get, set, touch, del, has, _store: store };