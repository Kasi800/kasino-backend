/*
 * app.js - Configuración de la aplicación Express
 * Define middlewares, rutas y manejo de errores centralizado
 */

const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");

// Rutas de la API
const authRoutes = require("./routes/authRoutes.js");
const meRoutes = require("./routes/meRoutes.js");
const gameSessionsRoutes = require("./routes/gameSessionsRoutes.js");
const gameParticipantsRoutes = require("./routes/gameParticipantsRoutes.js");
const gamesRoutes = require("./routes/gamesRoutes.js");
const transactionsRoutes = require("./routes/transactionsRoutes.js");
const usersRoutes = require("./routes/usersRoutes.js");
const walletsRoutes = require("./routes/walletsRoutes.js");
const friendshipsRoutes = require("./routes/friendshipsRoutes.js");
const dailyRewardsRoutes = require("./routes/dailyRewardsRoutes.js");
const rankingsRoutes = require("./routes/rankingsRoutes.js");

// Middleware centralizado de manejo de errores
const errorHandler = require("./middleware/errorHandler.js");

// Crear instancia de Express
const app = express();

// ============================================================
// MIDDLEWARES DE SEGURIDAD Y PROTECCIÓN
// ============================================================

// Configurar headers de seguridad HTTP
app.use(helmet());

// Limitar tasa de peticiones (100 por minuto) para prevenir abusos
app.use(rateLimit({ windowMs: 60000, max: 100 }));

// ============================================================
// PARSERS Y MIDDLEWARES DE DATOS
// ============================================================

// Parsear cuerpos JSON en las peticiones
app.use(express.json());

// Habilitar CORS para peticiones desde otros orígenes
const allowedOrigins = ["http://localhost:5173", "http://192.168.1.137:5173"];

app.use(
	cors({
		origin: function (origin, callback) {
			if (!origin) return callback(null, true);
			
			if (allowedOrigins.indexOf(origin) !== -1) {
				callback(null, true);
			} else {
				callback(new Error('No permitido por CORS'));
			}
		},
		credentials: true,
	})
);

// Middleware para parsear cookies (necesario para refresh tokens)
app.use(cookieParser());

// ============================================================
// SERVIR ARCHIVOS ESTÁTICOS
// ============================================================

// Servir archivos estáticos desde la carpeta public
app.use(express.static(path.join(__dirname, "public")));

// ============================================================
// RUTAS DE LA API
// ============================================================

app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/game-sessions", gameSessionsRoutes);
app.use("/api/game-participants", gameParticipantsRoutes);
app.use("/api/games", gamesRoutes);
app.use("/api/transactions", transactionsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/wallets", walletsRoutes);
app.use("/api/friendships", friendshipsRoutes);
app.use("/api/daily-rewards", dailyRewardsRoutes);
app.use("/api/rankings", rankingsRoutes);

// ============================================================
// MANEJO DE RUTAS NO ENCONTRADAS
// ============================================================

// Responder 404 para endpoints de API inexistentes
app.use("/api/*splat", (req, res) => {
    res.status(404).json({ ok: false, data: null, message: "API Endpoint not found" });
});

// ============================================================
// ENRUTADO SPA
// ============================================================

// Servir index.html para rutas no gestionadas por la API (Single Page App)
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================================
// MIDDLEWARE DE ERROR GLOBAL
// ============================================================

// Capturar y procesar errores de toda la aplicación
app.use(errorHandler);

module.exports = app;