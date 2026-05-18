const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('wallets', {
    id: {
      autoIncrement: true,
      type: DataTypes.BIGINT,
      allowNull: false,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    balance: {
      type: DataTypes.DECIMAL(15,2),
      allowNull: true,
      defaultValue: 0.00
    },
    currency: {
      type: DataTypes.STRING(10),
      allowNull: true,
      defaultValue: "COINS"
    }
  }, {
    sequelize,
    tableName: 'wallets',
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
        name: "uk_user_wallet",
        unique: true,
        using: "BTREE",
        fields: [
          { name: "user_id" },
          { name: "currency" },
        ]
      },
    ]
  });
};
