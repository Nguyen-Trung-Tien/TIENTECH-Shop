"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const ordersTable = await queryInterface.describeTable("Orders");
    if (!ordersTable.installmentPlan) {
      await queryInterface.addColumn("Orders", "installmentPlan", {
        type: Sequelize.JSON,
        allowNull: true,
      });
    }

    await queryInterface.createTable("OrderInvoices", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      orderId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: "Orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      companyName: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      taxCode: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      companyAddress: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      invoiceEmail: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("requested", "issued", "rejected"),
        allowNull: false,
        defaultValue: "requested",
      },
      invoiceUrl: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      rejectReason: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      issuedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"),
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("OrderInvoices");
    await queryInterface.removeColumn("Orders", "installmentPlan").catch(() => {});
  },
};
