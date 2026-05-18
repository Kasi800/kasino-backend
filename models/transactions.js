const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('transactions', {
    id: {
      autoIncrement: true,
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true
    },
    wallet_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: 'wallets',
        key: 'id'
      }
    },
    amount: {
      type: DataTypes.DECIMAL(15,2),
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('DEPOSIT','WITHDRAW','BET','WIN','BONUS','REFUND'),
      allowNull: false
    },
    game_session_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: 'game_sessions',
        key: 'id'
      }
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  }, {
    sequelize,
    tableName: 'transactions',
    timestamps: true,
    indexes: [
      {
        name: "PRIMARY",
        unique: true,
        using: "BTREE",
        fields: [
          { name: "id" },
        ]
      },
      {
        name: "game_session_id",
        using: "BTREE",
        fields: [
          { name: "game_session_id" },
        ]
      },
      {
        name: "idx_trans_wallet",
        using: "BTREE",
        fields: [
          { name: "wallet_id" },
        ]
      },
      {
        name: "idx_trans_created",
        using: "BTREE",
        fields: [
          { name: "createdAt" },
        ]
      },
    ]
  });
};
