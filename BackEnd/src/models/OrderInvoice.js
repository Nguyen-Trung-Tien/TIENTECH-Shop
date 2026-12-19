"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class OrderInvoice extends Model {
    static associate(models) {
      OrderInvoice.belongsTo(models.Order, { foreignKey: "orderId", as: "order" });
    }
  }

  OrderInvoice.init(
    {
      orderId: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      companyName: { type: DataTypes.STRING(255), allowNull: false },
      taxCode: { type: DataTypes.STRING(50), allowNull: false },
      companyAddress: { type: DataTypes.STRING(500), allowNull: false },
      invoiceEmail: { type: DataTypes.STRING(255), allowNull: false },
      status: {
        type: DataTypes.ENUM("requested", "issued", "rejected"),
        allowNull: false,
        defaultValue: "requested",
      },
      invoiceUrl: { type: DataTypes.STRING(500), allowNull: true },
      rejectReason: { type: DataTypes.STRING(255), allowNull: true },
      issuedAt: { type: DataTypes.DATE, allowNull: true },
    },
    {
      sequelize,
      modelName: "OrderInvoice",
      tableName: "OrderInvoices",
      timestamps: true,
    },
  );

  return OrderInvoice;
};
