"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class LoyaltyTransaction extends Model {
    static associate(models) {
      LoyaltyTransaction.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      LoyaltyTransaction.belongsTo(models.Order, { foreignKey: "orderId", as: "order" });
    }
  }

  LoyaltyTransaction.init(
    {
      userId: { type: DataTypes.INTEGER, allowNull: false },
      orderId: { type: DataTypes.INTEGER, allowNull: true },
      type: { type: DataTypes.ENUM("earn", "redeem", "adjust", "expire"), allowNull: false },
      points: { type: DataTypes.INTEGER, allowNull: false },
      balanceAfter: { type: DataTypes.INTEGER, allowNull: false },
      description: { type: DataTypes.STRING(255), allowNull: true },
    },
    {
      sequelize,
      modelName: "LoyaltyTransaction",
      tableName: "LoyaltyTransactions",
      timestamps: true,
    },
  );

  return LoyaltyTransaction;
};
