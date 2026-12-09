# 🎰 KasiNo — Plataforma de Casino Online en Tiempo Real

![Status](https://img.shields.io/badge/Status-En%20Desarrollo-yellow?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-TypeScript-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Logs-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-Real--Time-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**KasiNo** es una plataforma web interactiva de juegos de casino gratuitos diseñada bajo una arquitectura de alta disponibilidad y **Persistencia Políglota**. Combina juegos *Single Player* (Slots, Ruleta) y *Multiplayer* en tiempo real (Póker Texas Hold'em, Blackjack), priorizando la integridad financiera, la baja latencia y la trazabilidad completa de cada partida.

> **Proyecto Intermodular — G.S. Desarrollo de Aplicaciones Multiplataforma (DAM)**  
> Desarrollado por **Pablo Plazuelo Jiménez**.

---

## ✨ Características Principales

* **Juegos Clásicos y Multijugador:** Soporte para Blackjack, Póker Texas Hold'em (multijugador con gestión de salas y turnos), Ruleta Europea y Slots con RNG criptográficamente seguro.
* **Sistema Financiero Auditable (Ledger):** Desacoplamiento entre la identidad del usuario (`users`) y su saldo (`wallets`), registrando cada apuesta, premio o bono como una transacción inmutable (`transactions`).
* **Comunicación en Tiempo Real:** Uso de **WebSockets (Socket.IO)** para el flujo de partidas, sincronización de mesas y detección de presencia (estado *Online/Offline* de amigos).
* **Trazabilidad y Replays:** Almacenamiento de eventos paso a paso en **MongoDB**, permitiendo reconstruir cualquier partida para auditoría o visualización de *replays*.
* **Sistema de Retención y Social:** Gestión de amistades, rankings globales y recompensas diarias basadas en rachas consecutivas (*streaks*).
* **Crash Recovery (Reembolso de Seguridad):** Algoritmo automático en el arranque del servidor que detecta sesiones interrumpidas en Redis y reembolsa de forma atómica las apuestas a las billeteras correspondientes en MySQL.
* **Panel de Administración:** Control de usuarios (con *Soft Delete*), auditoría de transacciones por wallet y configuración dinámica de reglas de juego (*hot-config* mediante JSON).

---

## 🏗️ Arquitectura del Sistema

El sistema sigue un patrón **Cliente-Servidor (SPA + API de N-Capas)** con comunicación híbrida (**REST** para gestión/seguridad y **WebSockets** para *gameplay*) y **Persistencia Políglota**:

| Tecnología | Rol en la Arquitectura | Datos Gestionados |
| :--- | :--- | :--- |
| **MySQL 8** | *La Bóveda (ACID)* | Usuarios, Wallets, Transacciones inmutables, Catálogo de juegos y resumen final de sesiones. |
| **Redis** | *El Motor (Hot Data)* | Estado efímero de las partidas activas (turnos, cartas en mesa, botes, temporizadores) con latencia `<1ms`. |
| **MongoDB** | *La Caja Negra (Logs)* | Registro cronológico de alta escritura (`game_logs`) con cada acción polimórfica de las partidas. |

```text
[ Cliente SPA (Frontend) ]
      │             │
  HTTPS/REST    WSS (Socket.IO)
      │             │
      ▼             ▼
[ Backend API (Node.js + TypeScript) ]
      │             │              │
      ▼             ▼              ▼
  [ MySQL ]     [ Redis ]     [ MongoDB ]
 (Dinero/ACID) (Estado Vivo)  (Game Logs)
```

---

## 🚀 Instalación y Despliegue Rápido (Docker)

Todo el entorno de persistencia y ejecución está contenerizado para levantar el proyecto en segundos.

### Prerrequisitos
* [Docker](https://www.docker.com/) y Docker Compose
* [Node.js](https://nodejs.org/) (v18+ recomendada)

### Pasos
1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/tu-usuario/kasino.git
   cd kasino
   ```

2. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz basándote en `.env.example`:
   ```env
   # Database Configuration
   DB_HOST=db
   DB_USER=test
   DB_PASSWORD=test
   DB_NAME=test_db
   DB_ROOT_PASSWORD=root

   #Redis
   REDIS_URL=
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_DB=0
   REDIS_SESSION_TTL_SECONDS=21600

   #MongoDB
   MONGO_URI=mongodb://localhost:27017
   MONGO_DB_NAME=kasino_logs

   # PHPMyAdmin Configuration
   PMA_HOST=db
   PMA_USER=root
   PMA_PASSWORD=root

   # Ports Configuration
   PORT=3000
   DB_PORT=3306
   PHPMYADMIN_PORT=8080

   # PHP Configuration (para phpMyAdmin)
   PHP_MEMORY_LIMIT=256M
   PHP_MAX_EXECUTION_TIME=30
   PHP_UPLOAD_MAX_FILESIZE=20M
   PHP_POST_MAX_SIZE=20M
   ```

3. **Levantar la infraestructura con Docker Compose:**
   ```bash
   docker-compose up -d
   ```

4. **Ejecutar el esquema inicial de MySQL:**
   Importa el archivo `dump/kasinoDB.sql` en tu instancia de MySQL para crear las tablas, índices y datos semilla de los juegos.

5. **Iniciar Backend:**
   ```bash
   # En /backend
   npm install && npm run dev
   ```

---

## 🔌 Endpoints Principales (Resumen)

### API REST (Gestión y Auditoría)
* `POST /api/auth/register` — Registro de usuario e inicialización automática de Wallet.
* `POST /api/auth/login` — Autenticación y emisión de token JWT.
* `GET /api/me/wallet` — Consulta de wallet actual.
* `GET /api/me/wallet/transactions` — Historial paginado de movimientos financieros.
* `GET /api/games` — Catálogo de juegos y límites de apuesta.
* `POST /api/game-sessions` — Creación de nueva mesa/sesión.
* `GET /api/game-sessions/:sessionId/replay` — Recuperación del log completo de una partida desde MongoDB.

### Eventos WebSocket (Gameplay)
* **Cliente ➔ Servidor:** `JOIN_ROOM`, `PLAYER_ACTION` (`BET`, `CALL`, `FOLD`, `HIT`, `STAND`), `CHAT_MESSAGE`.
* **Servidor ➔ Cliente:** `GAME_UPDATE`, `GAME_ENDED`, `ERROR`.

---

## 🗺️ Roadmap (Metodología Agile / Scrum)

- [x] **Sprint 1:** Arquitectura, Dockerización, BD Híbrida y Autenticación JWT.
- [x] **Sprint 2:** Core Financiero (Wallets, Transacciones ACID) y Lobby.
- [x] **Sprint 3:** Motor de Juego Base, WebSocket Gateway, RNG Seguro y Logs en MongoDB.
- [x] **Sprint 4:** Implementación de Juegos (Slots, Ruleta, Blackjack y Póker).
- [ ] **Sprint 5:** Sistema Social, Daily Rewards (Rachas), Rankings y Panel de Administración.

---

## 📄 Licencia

Este proyecto está desarrollado con fines educativos y de portafolio bajo la licencia **MIT**.