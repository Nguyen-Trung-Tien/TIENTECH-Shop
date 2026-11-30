"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ProductAlert extends Model {
    static associate(models) {
      ProductAlert.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      ProductAlert.belongsTo(models.Product, { foreignKey: "productId", as: "product" });
      ProductAlert.belongsTo(models.ProductVariant, { foreignKey: "variantId", as: "variant" });
    }
  }

  ProductAlert.init(
    {
      userId: { type: DataTypes.INTEGER, allowNull: false },
      productId: { type: DataTypes.INTEGER, allowNull: false },
      variantId: { type: DataTypes.INTEGER, allowNull: true },
      alertType: {
        type: DataTypes.ENUM("price_drop", "back_in_stock"),
        allowNull: false,
      },
      targetPrice: { type: DataTypes.DECIMAL(15, 2), allowNull: true },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      triggeredAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "ProductAlert",
      tableName: "ProductAlerts",
      timestamps: true,
    }
  );

  return ProductAlert;
};
