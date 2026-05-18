const Sequelize = require('sequelize');
module.exports = function(sequelize, DataTypes) {
  return sequelize.define('refresh_tokens', {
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
    token_hash: {
      type: DataTypes.CHAR(64),
      allowNull: false,
      unique: "uk_refresh_token_hash"
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    replaced_by_token_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: 'refresh_tokens',
        key: 'id'
      }
    },
    created_by_ip: {
      type: DataTypes.STRING(45),
      allowNull: true
    },
    user_agent: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  }, {
    sequelize,
    tableName: 'refresh_tokens',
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
        name: "uk_refresh_token_hash",
        unique: true,
        using: "BTREE",
        fields: [
          { name: "token_hash" },
        ]
      },
      {
        name: "idx_refresh_user",
        using: "BTREE",
        fields: [
          { name: "user_id" },
        ]
      },
      {
        name: "idx_refresh_expires",
        using: "BTREE",
        fields: [
          { name: "expires_at" },
        ]
      },
      {
        name: "idx_refresh_revoked",
        using: "BTREE",
        fields: [
          { name: "revoked_at" },
        ]
      },
      {
        name: "fk_refresh_replaced_by",
        using: "BTREE",
        fields: [
          { name: "replaced_by_token_id" },
        ]
      },
    ]
  });
};
