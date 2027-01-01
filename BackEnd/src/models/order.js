"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate(models) {
      Order.belongsTo(models.User, { foreignKey: "userId", as: "user" });

      Order.hasMany(models.OrderItem, {
        foreignKey: "orderId",
        as: "orderItems",
        onDelete: "CASCADE",
      });
      Order.hasOne(models.Payment, {
        foreignKey: "orderId",
        as: "payment",
        onDelete: "CASCADE",
      });
      Order.hasOne(models.OrderInvoice, {
        foreignKey: "orderId",
        as: "invoice",
      });
    }
  }

  Order.init(
    {
      orderCode: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        // references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      totalPrice: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM(
          "pending", // chờ xử lý
          "confirmed", // khách xác nhận
          "processing",
          "shipped",
          "shipping",
          "delivered",
          "completed", // đã nhận hàng
          "cancelled", // đã hủy
          "cancel_requested", // đang yêu cầu hủy
        ),
        defaultValue: "pending",
      },
      cancelReason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      confirmationHistory: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        comment: "Lưu lịch sử hành động xác nhận/hủy đơn của khách.",
      },
      shippingAddress: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      receiverName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      receiverPhone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      paymentMethod: {
        type: DataTypes.ENUM("cod", "bank", "paypal", "momo", "vnpay"),
        defaultValue: "cod",
      },
      paymentStatus: {
        type: DataTypes.ENUM("unpaid", "paid", "refund_pending", "refunded"),
        defaultValue: "unpaid",
      },
      orderDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deliveredAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      voucherCode: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      discountAmount: {
        type: DataTypes.DECIMAL(15, 2),
        defaultValue: 0,
      },
      pointsUsed: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      pointsDiscount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      note: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      shippingProvider: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      shippingFee: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      trackingCode: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      estimatedDeliveryAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      shippingStatus: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      shippingMeta: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      installmentPlan: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      idempotencyKey: {
        type: DataTypes.STRING(128),
        allowNull: true,
        unique: true,
      },
      version: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "Order",
      tableName: "Orders",
      timestamps: true,
      version: true,
      indexes: [
        { fields: ["userId"] },
        { fields: ["status"] },
        { fields: ["status", "paymentStatus", "createdAt"] },
      ],
    },
  );

  return Order;
};
