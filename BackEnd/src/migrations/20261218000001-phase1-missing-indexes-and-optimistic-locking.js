"use strict";

const {
  addColumnIfNotExists,
  removeColumnIfExists,
  addIndexIfNotExists,
  removeIndexIfExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Missing composite indexes per docs/03-database-migration-safety.md
    await addIndexIfNotExists(
      queryInterface,
      "ProductAlerts",
      ["userId", "productId", "alertType", "isActive"],
      { name: "idx_productalerts_user_prod_type_active" },
    );

    await addIndexIfNotExists(
      queryInterface,
      "ChatSessions",
      ["status", "assignedAdminId"],
      { name: "idx_chatsessions_status_admin" },
    );

    await addIndexIfNotExists(
      queryInterface,
      "WarrantyRecords",
      ["orderItemId"],
      { name: "idx_warranty_order_item" },
    );

    await addIndexIfNotExists(
      queryInterface,
      "TradeInRequests",
      ["userId", "status"],
      { name: "idx_tradein_user_status" },
    );

    // 2. Optimistic Locking (version) on Orders & ProductVariants
    await addColumnIfNotExists(queryInterface, "Orders", "version", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });

    await addColumnIfNotExists(queryInterface, "ProductVariants", "version", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  },

  async down(queryInterface) {
    await removeColumnIfExists(queryInterface, "ProductVariants", "version");
    await removeColumnIfExists(queryInterface, "Orders", "version");

    await removeIndexIfExists(queryInterface, "TradeInRequests", "idx_tradein_user_status");
    await removeIndexIfExists(queryInterface, "WarrantyRecords", "idx_warranty_order_item");
    await removeIndexIfExists(queryInterface, "ChatSessions", "idx_chatsessions_status_admin");
    await removeIndexIfExists(
      queryInterface,
      "ProductAlerts",
      "idx_productalerts_user_prod_type_active",
    );
  },
};
