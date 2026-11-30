"use strict";
const {
  createTableIfNotExists,
  dropTableIfExists,
  addIndexIfNotExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    await createTableIfNotExists(queryInterface, "ProductAlerts", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      variantId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "ProductVariants", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      alertType: {
        type: Sequelize.ENUM("price_drop", "back_in_stock"),
        allowNull: false,
      },
      targetPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      triggeredAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await addIndexIfNotExists(
      queryInterface,
      "ProductAlerts",
      ["productId", "alertType", "isActive"],
      { name: "idx_productalerts_product_type_active" }
    );
    await addIndexIfNotExists(
      queryInterface,
      "ProductAlerts",
      ["userId", "isActive"],
      { name: "idx_productalerts_user_active" }
    );

    await createTableIfNotExists(queryInterface, "AbandonedCartLogs", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      cartId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Carts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      reminderStage: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      sentAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      recoveredOrderId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await addIndexIfNotExists(
      queryInterface,
      "AbandonedCartLogs",
      ["cartId", "reminderStage"],
      { name: "idx_abandonedcart_cart_stage" }
    );
  },

  async down(queryInterface) {
    await dropTableIfExists(queryInterface, "AbandonedCartLogs");
    await dropTableIfExists(queryInterface, "ProductAlerts");
  },
};
