"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class InventoryLog extends Model {
    static associate(models) {
      InventoryLog.belongsTo(models.Product, {
        foreignKey: "productId",
        as: "product",
        onDelete: "RESTRICT",
      });
      InventoryLog.belongsTo(models.ProductVariant, {
        foreignKey: "variantId",
        as: "variant",
        onDelete: "RESTRICT",
      });
      InventoryLog.belongsTo(models.Order, {
        foreignKey: "orderId",
        as: "order",
        onDelete: "RESTRICT",
      });
    }
  }

  InventoryLog.init(
    {
      productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      variantId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      orderId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      changeAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      stockBefore: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      stockAfter: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      reason: {
        type: DataTypes.ENUM(
          "order_created",
          "order_cancelled",
          "order_returned",
          "manual_adjustment",
        ),
        allowNull: false,
        defaultValue: "order_created",
      },
      actorId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      note: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "InventoryLog",
      tableName: "InventoryLogs",
      timestamps: true,
      indexes: [
        { name: "idx_inventory_logs_product_created", fields: ["productId", "createdAt"] },
        { name: "idx_inventory_logs_order_id", fields: ["orderId"] },
      ],
    },
  );

  return InventoryLog;
};
