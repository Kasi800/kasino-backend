// config/sequelize.js
const { logMensaje } = require("../utils/logger.js");
const { Sequelize } = require("sequelize");
// Importar fichero de configuración con variables de entorno
const config = require("./config.js");

// Instanciar sequelize  para conectar a mysql
const sequelize = new Sequelize(
  config.db.name, // nombre bd
  config.db.user, // usuario
  config.db.password, // password
  {
    // objeto con opciones de conexion
    host: config.db.host, // Cambia esto por la dirección del servidor MySQL
    port: config.db.port, // Cambia esto por el puerto del servidor MySql
    dialect: "mysql", // Especificar el dialecto de la base de datos
    // logging: false, // Desactiva el logging de las consultas SQL
    pool: {
      max: 10, // Máximo de conexiones abiertas (default: 5)
      min: 0, // Mínimo de conexiones abiertas (default: 0)
      acquire: 30000, // Tiempo máximo (ms) para intentar conectar antes de lanzar error
      idle: 10000 // Tiempo máximo (ms) que una conexión puede estar inactiva antes de cerrarse
    },
    logging: (msg) => {
      if (msg.includes("ERROR")) {
        console.error("Error de Sequelize:", msg);
      }
    },
  }
);

module.exports = sequelize; // Exportar la instancia de Sequelize para usarla en otros archivos
