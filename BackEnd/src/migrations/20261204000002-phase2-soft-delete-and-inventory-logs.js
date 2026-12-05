"use strict";

const {
  tableExists,
  createTableIfNotExists,
  dropTableIfExists,
  columnExists,
  addColumnIfNotExists,
  removeColumnIfExists,
  addIndexIfNotExists,
  removeIndexIfExists,
} = require("../utils/migrationHelper");

const PARANOID_TABLES = [
  "Users",
  "Products",
  "ProductVariants",
  "Categories",
  "Brands",
  "Vouchers",
];

const ACTIVE_FLAG_UNIQUE_TARGETS = [
  { table: "Users", column: "email", indexName: "uq_users_email_active" },
  { table: "Products", column: "slug", indexName: "uq_products_slug_active" },
  { table: "ProductVariants", column: "sku", indexName: "uq_product_variants_sku_active" },
  { table: "Vouchers", column: "code", indexName: "uq_vouchers_code_active" },
];

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Add deletedAt to 6 catalog/history tables
    for (const tableName of PARANOID_TABLES) {
      await addColumnIfNotExists(queryInterface, tableName, "deletedAt", {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      });
    }

    // 2. Add generated activeFlag column + partial unique indexes for soft delete
    for (const { table, column, indexName } of ACTIVE_FLAG_UNIQUE_TARGETS) {
      if (!(await tableExists(queryInterface, table))) continue;
      if (!(await columnExists(queryInterface, table, "activeFlag"))) {
        await queryInterface.sequelize.query(
          `ALTER TABLE \`${table}\` ADD COLUMN \`activeFlag\` TINYINT GENERATED ALWAYS AS (IF(\`deletedAt\` IS NULL, 1, NULL)) VIRTUAL`,
        );
      }
      await addIndexIfNotExists(queryInterface, table, [column, "activeFlag"], {
        name: indexName,
        unique: true,
      });
    }

    await addIndexIfNotExists(queryInterface, "Products", ["isFlashSale", "deletedAt"], {
      name: "idx_products_flash_sale_deleted",
    });

    // 3. Create InventoryLogs table (append-only stock audit trail)
    await createTableIfNotExists(queryInterface, "InventoryLogs", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      variantId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "ProductVariants", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      orderId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      changeAmount: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stockBefore: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stockAfter: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      reason: {
        type: Sequelize.ENUM(
          "order_created",
          "order_cancelled",
          "order_returned",
          "manual_adjustment",
        ),
        allowNull: false,
        defaultValue: "order_created",
      },
      actorId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      note: {
        type: Sequelize.STRING,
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

    await addIndexIfNotExists(queryInterface, "InventoryLogs", ["productId", "createdAt"], {
      name: "idx_inventory_logs_product_created",
    });
    await addIndexIfNotExists(queryInterface, "InventoryLogs", ["orderId"], {
      name: "idx_inventory_logs_order_id",
    });
  },

  async down(queryInterface) {
    await removeIndexIfExists(queryInterface, "InventoryLogs", "idx_inventory_logs_order_id");
    await removeIndexIfExists(
      queryInterface,
      "InventoryLogs",
      "idx_inventory_logs_product_created",
    );
    await dropTableIfExists(queryInterface, "InventoryLogs");

    await removeIndexIfExists(queryInterface, "Products", "idx_products_flash_sale_deleted");

    for (const { table, indexName } of [...ACTIVE_FLAG_UNIQUE_TARGETS].reverse()) {
      await removeIndexIfExists(queryInterface, table, indexName);
      await removeColumnIfExists(queryInterface, table, "activeFlag");
    }

    for (const tableName of [...PARANOID_TABLES].reverse()) {
      await removeColumnIfExists(queryInterface, tableName, "deletedAt");
    }
  },
};
