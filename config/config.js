/*
 * config.js - Configuración centralizada de la aplicación
 * Carga variables de entorno y proporciona valores por defecto
 */

// ============================================================
// CARGAR VARIABLES DE ENTORNO
// ============================================================

// Cargar archivo .env en la raíz del proyecto
require("dotenv").config({
  path: `.env`
});

// ============================================================
// CONFIGURACIÓN DE LA APLICACIÓN
// ============================================================

module.exports = {
  // Puerto del servidor (por defecto 3000)
  port: process.env.PORT || 3000,
  node_env: process.env.NODE_ENV || "development",

  // Configuración de la base de datos
  db: {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "test",
    name: process.env.DB_NAME || "kasino_db",
    port: process.env.DB_PORT || 3306,
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET || "CHANGE_ME_IN_ENV",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
    refreshExpiresInDays: Number(process.env.REFRESH_EXPIRES_DAYS || 7),
    bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 12),

    jwtIssuer: process.env.JWT_ISSUER || "kasino-backend",
    jwtAudience: process.env.JWT_AUDIENCE || "kasino-clients",
  },

  redis: {
    url: process.env.REDIS_URL || null,
    db: Number(process.env.REDIS_DB || 0),
    sessionTtlSeconds: Number(process.env.REDIS_SESSION_TTL_SECONDS || 21600), // 6h
    password: process.env.REDIS_PASSWORD || null,
  },

  mongo: {
    uri: process.env.MONGO_URI || "mongodb://localhost:27017",
    rootUser: process.env.MONGO_ROOT_USER || null,
    password: process.env.MONGO_ROOT_PASSWORD || null,
    dbName: process.env.MONGO_DB_NAME || "kasino_logs",
  }
};