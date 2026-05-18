var DataTypes = require("sequelize").DataTypes;
var _daily_rewards = require("./daily_rewards");
var _friendships = require("./friendships");
var _game_participants = require("./game_participants");
var _game_sessions = require("./game_sessions");
var _games = require("./games");
var _refresh_tokens = require("./refresh_tokens");
var _transactions = require("./transactions");
var _users = require("./users");
var _wallets = require("./wallets");

function initModels(sequelize) {
  var daily_rewards = _daily_rewards(sequelize, DataTypes);
  var friendships = _friendships(sequelize, DataTypes);
  var game_participants = _game_participants(sequelize, DataTypes);
  var game_sessions = _game_sessions(sequelize, DataTypes);
  var games = _games(sequelize, DataTypes);
  var refresh_tokens = _refresh_tokens(sequelize, DataTypes);
  var transactions = _transactions(sequelize, DataTypes);
  var users = _users(sequelize, DataTypes);
  var wallets = _wallets(sequelize, DataTypes);

  game_participants.belongsTo(game_sessions, { as: "game_session", foreignKey: "game_session_id"});
  game_sessions.hasMany(game_participants, { as: "game_participants", foreignKey: "game_session_id"});
  transactions.belongsTo(game_sessions, { as: "game_session", foreignKey: "game_session_id"});
  game_sessions.hasMany(transactions, { as: "transactions", foreignKey: "game_session_id"});
  game_sessions.belongsTo(games, { as: "game", foreignKey: "game_id"});
  games.hasMany(game_sessions, { as: "game_sessions", foreignKey: "game_id"});
  refresh_tokens.belongsTo(refresh_tokens, { as: "replaced_by_token", foreignKey: "replaced_by_token_id"});
  refresh_tokens.hasMany(refresh_tokens, { as: "refresh_tokens", foreignKey: "replaced_by_token_id"});
  daily_rewards.belongsTo(users, { as: "user", foreignKey: "user_id"});
  users.hasMany(daily_rewards, { as: "daily_rewards", foreignKey: "user_id"});
  friendships.belongsTo(users, { as: "requester", foreignKey: "requester_id"});
  users.hasMany(friendships, { as: "friendships", foreignKey: "requester_id"});
  friendships.belongsTo(users, { as: "receiver", foreignKey: "receiver_id"});
  users.hasMany(friendships, { as: "receiver_friendships", foreignKey: "receiver_id"});
  game_participants.belongsTo(users, { as: "user", foreignKey: "user_id"});
  users.hasMany(game_participants, { as: "game_participants", foreignKey: "user_id"});
  refresh_tokens.belongsTo(users, { as: "user", foreignKey: "user_id"});
  users.hasMany(refresh_tokens, { as: "refresh_tokens", foreignKey: "user_id"});
  wallets.belongsTo(users, { as: "user", foreignKey: "user_id"});
  users.hasMany(wallets, { as: "wallets", foreignKey: "user_id"});
  transactions.belongsTo(wallets, { as: "wallet", foreignKey: "wallet_id"});
  wallets.hasMany(transactions, { as: "transactions", foreignKey: "wallet_id"});

  return {
    daily_rewards,
    friendships,
    game_participants,
    game_sessions,
    games,
    refresh_tokens,
    transactions,
    users,
    wallets,
  };
}
module.exports = initModels;
module.exports.initModels = initModels;
module.exports.default = initModels;
