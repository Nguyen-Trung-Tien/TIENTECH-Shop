"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class AbandonedCartLog extends Model {
    static associate(models) {
      AbandonedCartLog.belongsTo(models.Cart, { foreignKey: "cartId", as: "cart" });
      AbandonedCartLog.belongsTo(models.User, { foreignKey: "userId", as: "user" });
    }
  }

  AbandonedCartLog.init(
    {
      cartId: { type: DataTypes.INTEGER, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      reminderStage: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      sentAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      recoveredOrderId: { type: DataTypes.INTEGER, allowNull: true },
    },
    {
      sequelize,
      modelName: "AbandonedCartLog",
      tableName: "AbandonedCartLogs",
      timestamps: true,
    }
  );

  return AbandonedCartLog;
};
