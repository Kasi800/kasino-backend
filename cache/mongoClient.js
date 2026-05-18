/**
 * cache/mongoClient.js
 * Cliente MongoDB singleton para logs (Game_Logs).
 */
const { MongoClient } = require("mongodb");
const { mongo } = require("../config/config.js");

let client = null;

function getMongoClient() {
  if (client) return client;
  const uri = mongo.uri && mongo.password
      ? mongo.uri.replace("mongodb://", `mongodb://${mongo.rootUser}:${mongo.password}@`)
      : mongo.uri;
  client = new MongoClient(uri);
  return client;
}

async function connectMongo() {
  const c = getMongoClient();
  // Evita conectar dos veces si ya está conectado
  await c.connect();
  return c;
}

async function disconnectMongo() {
  if (!client) return;
  await client.close();
  client = null;
}

async function getMongoDb() {
  const c = await connectMongo();
  return c.db(mongo.dbName);
}

module.exports = {
  getMongoClient,
  connectMongo,
  disconnectMongo,
  getMongoDb,
};