"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class LoyaltyReward extends Model {
    static associate(models) {
      LoyaltyReward.belongsTo(models.Voucher, { foreignKey: "voucherId", as: "voucher" });
    }
  }

  LoyaltyReward.init(
    {
      title: { type: DataTypes.STRING(150), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: true },
      pointsCost: { type: DataTypes.INTEGER, allowNull: false },
      voucherId: { type: DataTypes.INTEGER, allowNull: true },
      stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      modelName: "LoyaltyReward",
      tableName: "LoyaltyRewards",
      timestamps: true,
    },
  );

  return LoyaltyReward;
};
