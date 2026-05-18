/**
 * ws/tableStateStoreRedis.js
 * Persistencia “estado vivo” de table_state en Redis.
 */
const { getRedisClient } = require("../cache/redisClient.js");
const { redis: redisConfig } = require("../config/config.js");

function key(sessionId) {
  return `kasino:session:${String(sessionId)}:table_state`;
}

function ttlSeconds() {
  return Number(redisConfig?.sessionTtlSeconds || 21600);
}

async function getTableState(sessionId) {
  const client = getRedisClient();
  const raw = await client.get(key(sessionId));
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function setTableState(sessionId, state) {
  const client = getRedisClient();
  await client.set(key(sessionId), JSON.stringify(state), { EX: ttlSeconds() });
  return true;
}

async function delTableState(sessionId) {
  const client = getRedisClient();
  await client.del(key(sessionId));
  return true;
}

module.exports = {
  getTableState,
  setTableState,
  delTableState,
};