/**
 * ws/sessionStoreRedis.js
 * L2 (Redis): metadatos de presencia por sessionId.
 */
const { getRedisClient } = require("../cache/redisClient.js");
const { redis: redisConfig } = require("../config/config.js");

function key(sessionId) {
  return `kasino:session:${String(sessionId)}:presence`;
}

function ttlSeconds() {
  return Number(redisConfig?.sessionTtlSeconds || 21600);
}

async function setPresence(sessionId, meta = {}) {
  const client = getRedisClient();
  const payload = {
    sessionId: String(sessionId),
    lastAccessAt: Number(meta.lastAccessAt || Date.now()),
  };
  await client.set(key(sessionId), JSON.stringify(payload), { EX: ttlSeconds() });
  return true;
}

async function getPresence(sessionId) {
  const client = getRedisClient();
  const raw = await client.get(key(sessionId));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function hasPresence(sessionId) {
  const client = getRedisClient();
  const exists = await client.exists(key(sessionId));
  return exists === 1;
}

async function touchPresence(sessionId) {
  // Actualiza lastAccessAt y renueva TTL
  return setPresence(sessionId, { lastAccessAt: Date.now() });
}

async function delPresence(sessionId) {
  const client = getRedisClient();
  await client.del(key(sessionId));
  return true;
}

module.exports = {
  setPresence,
  getPresence,
  hasPresence,
  touchPresence,
  delPresence,
};