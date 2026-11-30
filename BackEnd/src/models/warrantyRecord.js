"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class WarrantyRecord extends Model {
    static associate(models) {
      WarrantyRecord.belongsTo(models.OrderItem, { foreignKey: "orderItemId", as: "orderItem" });
      WarrantyRecord.belongsTo(models.Order, { foreignKey: "orderId", as: "order" });
      WarrantyRecord.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      WarrantyRecord.belongsTo(models.Product, { foreignKey: "productId", as: "product" });
    }
  }

  WarrantyRecord.init(
    {
      orderItemId: { type: DataTypes.INTEGER, allowNull: false },
      orderId: { type: DataTypes.INTEGER, allowNull: false },
      userId: { type: DataTypes.INTEGER, allowNull: true },
      productId: { type: DataTypes.INTEGER, allowNull: true },
      serialOrImei: { type: DataTypes.STRING(120), allowNull: false, unique: true },
      warrantyMonths: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 12 },
      activatedAt: { type: DataTypes.DATE, allowNull: true },
      expiresAt: { type: DataTypes.DATE, allowNull: true },
      status: {
        type: DataTypes.ENUM("active", "expired", "in_repair", "replaced", "void"),
        allowNull: false,
        defaultValue: "active",
      },
      claimHistory: { type: DataTypes.JSON, allowNull: true, defaultValue: [] },
    },
    {
      sequelize,
      modelName: "WarrantyRecord",
      tableName: "WarrantyRecords",
      timestamps: true,
    }
  );

  return WarrantyRecord;
};
