"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const orderItemsDesc = await queryInterface.describeTable("OrderItems");
    if (!orderItemsDesc.isFlashSale) {
      await queryInterface.addColumn("OrderItems", "isFlashSale", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
    }

    await queryInterface.changeColumn("Orders", "paymentStatus", {
      type: Sequelize.ENUM("unpaid", "paid", "refund_pending", "refunded"),
      allowNull: false,
      defaultValue: "unpaid",
    });

    await queryInterface.changeColumn("Payments", "status", {
      type: Sequelize.ENUM("pending", "completed", "failed", "refund_pending", "refunded"),
      allowNull: false,
      defaultValue: "pending",
    });
  },

  async down(queryInterface, Sequelize) {
    const orderItemsDesc = await queryInterface.describeTable("OrderItems");
    if (orderItemsDesc.isFlashSale) {
      await queryInterface.removeColumn("OrderItems", "isFlashSale");
    }

    await queryInterface.changeColumn("Orders", "paymentStatus", {
      type: Sequelize.ENUM("unpaid", "paid", "refunded"),
      allowNull: false,
      defaultValue: "unpaid",
    });

    await queryInterface.changeColumn("Payments", "status", {
      type: Sequelize.ENUM("pending", "completed", "failed", "refunded"),
      allowNull: false,
      defaultValue: "pending",
    });
  },
};
