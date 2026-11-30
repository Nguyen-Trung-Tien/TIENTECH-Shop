"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class TradeInRequest extends Model {
    static associate(models) {
      TradeInRequest.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      TradeInRequest.belongsTo(models.Product, { foreignKey: "targetProductId", as: "targetProduct" });
    }
  }

  TradeInRequest.init(
    {
      requestCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      userId: { type: DataTypes.INTEGER, allowNull: true },
      customerName: { type: DataTypes.STRING(120), allowNull: false },
      customerPhone: { type: DataTypes.STRING(30), allowNull: false },
      deviceCategory: { type: DataTypes.STRING(60), allowNull: false },
      deviceModel: { type: DataTypes.STRING(160), allowNull: false },
      storageCapacity: { type: DataTypes.STRING(60), allowNull: true },
      conditionGrade: {
        type: DataTypes.ENUM("like_new", "good", "fair", "damaged"),
        allowNull: false,
        defaultValue: "good",
      },
      conditionNotes: { type: DataTypes.TEXT, allowNull: true },
      images: { type: DataTypes.JSON, allowNull: true },
      estimatedMinPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
      estimatedMaxPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
      finalOfferPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
      aiAssessment: { type: DataTypes.JSON, allowNull: true },
      targetProductId: { type: DataTypes.INTEGER, allowNull: true },
      status: {
        type: DataTypes.ENUM("pending", "quoted", "accepted", "completed", "rejected"),
        allowNull: false,
        defaultValue: "pending",
      },
    },
    {
      sequelize,
      modelName: "TradeInRequest",
      tableName: "TradeInRequests",
      timestamps: true,
    }
  );

  return TradeInRequest;
};
