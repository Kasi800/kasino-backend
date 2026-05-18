/**
 * cache/redisClient.js
 * Cliente Redis único para toda la aplicación.
 */
const { createClient } = require("redis");
const { redis: redisConfig } = require("../config/config.js");
const { logMensaje, logError, logWarn } = require("../utils/logger.js");

let client = null;

function getRedisClient() {
  if (client) return client;

  const options = {};
  if (redisConfig && redisConfig.url) {
    options.url = redisConfig.url && redisConfig.password
      ? redisConfig.url.replace("redis://", `redis://:${redisConfig.password}@`)
      : redisConfig.url;
  }

  client = createClient(options);

  client.on("error", (err) => {
    logError("redis.error", { message: err?.message, stack: err?.stack });
  });

  return client;
}

/**
 * Conecta Redis.
 */
async function connectRedis() {
  const c = getRedisClient();

  // Evitar conectar dos veces si ya está abierto.
  if (c.isOpen) return c;

  try {
    await c.connect();

    // Si se ha definido DB en config
    if (redisConfig && Number.isInteger(redisConfig.db)) {
      try {
        await c.select(redisConfig.db);
      } catch (e) {
        // select puede fallar si Redis no soporta SELECT según config; se registra warning.
        logWarn("redis.select.failed", { db: redisConfig.db, message: e?.message });
      }
    }

    logMensaje("redis.connected", { url: redisConfig?.url || null, db: redisConfig?.db });
    return c;
  } catch (err) {
    logError("redis.connect.failed", { message: err?.message, stack: err?.stack });
    throw err;
  }
}

/**
 * Desconecta Redis.
 */
async function disconnectRedis() {
  if (!client) return;

  try {
    if (client.isOpen) {
      await client.quit();
      logMensaje("redis.disconnected");
    }
  } catch (err) {
    // Si quit falla, se intenta cerrar a la fuerza
    logWarn("redis.quit.failed", { message: err?.message });
    try {
      await client.disconnect();
    } catch {}
  } finally {
    client = null;
  }
}

module.exports = {
  getRedisClient,
  connectRedis,
  disconnectRedis,
};