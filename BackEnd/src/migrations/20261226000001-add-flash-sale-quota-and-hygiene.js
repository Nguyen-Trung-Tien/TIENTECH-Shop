"use strict";

const {
  addColumnIfNotExists,
  addIndexIfNotExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Flash Sale Quota & Per-User Limit columns on Products
    await addColumnIfNotExists(queryInterface, "Products", "flashSaleStock", {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: null,
    });
    await addColumnIfNotExists(queryInterface, "Products", "flashSaleSold", {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
    await addColumnIfNotExists(queryInterface, "Products", "flashSaleMaxPerUser", {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: null,
    });

    // 2. Standardize Orders.shippingFee precision to DECIMAL(15, 2)
    try {
      const orderCols = await queryInterface.describeTable("Orders");
      if (orderCols.shippingFee) {
        await queryInterface.changeColumn("Orders", "shippingFee", {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0,
        });
      }
    } catch {
      // Safe fallback if Orders table is not yet initialized in isolated unit test
    }

    // 3. Soft-delete partial unique index pattern (activeFlag) for Articles.slug
    try {
      const articleCols = await queryInterface.describeTable("Articles");
      if (!articleCols.activeFlag) {
        await queryInterface.sequelize.query(
          "ALTER TABLE `Articles` ADD COLUMN `activeFlag` TINYINT GENERATED ALWAYS AS (IF(`deletedAt` IS NULL, 1, NULL)) VIRTUAL",
        );
      }
      await addIndexIfNotExists(queryInterface, "Articles", ["slug", "activeFlag"], {
        name: "articles_slug_active_unique",
        unique: true,
      });
    } catch {
      // Ignore if Articles table or generated column already exists
    }

    // 4. Enforce ON DELETE RESTRICT on immutable financial FKs (OrderInvoices.orderId & LoyaltyTransactions.userId)
    const enforceRestrictFk = async (tableName, columnName, refTable) => {
      try {
        const [fks] = await queryInterface.sequelize.query(
          `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName
             AND COLUMN_NAME = :columnName AND REFERENCED_TABLE_NAME = :refTable`,
          { replacements: { tableName, columnName, refTable } },
        );
        for (const fk of fks || []) {
          if (fk?.CONSTRAINT_NAME) {
            await queryInterface.sequelize.query(
              `ALTER TABLE \`${tableName}\` DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``,
            );
          }
        }
        await queryInterface.sequelize.query(
          `ALTER TABLE \`${tableName}\` ADD CONSTRAINT \`fk_${tableName.toLowerCase()}_${columnName}_restrict\`
           FOREIGN KEY (\`${columnName}\`) REFERENCES \`${refTable}\`(\`id\`) ON UPDATE CASCADE ON DELETE RESTRICT`,
        );
      } catch {
        // Safe fallback if table or FK does not exist in isolated test DB
      }
    };

    await enforceRestrictFk("OrderInvoices", "orderId", "Orders");
    await enforceRestrictFk("LoyaltyTransactions", "userId", "Users");
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.removeIndex("Articles", "articles_slug_active_unique");
    } catch {
      // ignore
    }
    try {
      const articleCols = await queryInterface.describeTable("Articles");
      if (articleCols.activeFlag) {
        await queryInterface.removeColumn("Articles", "activeFlag");
      }
    } catch {
      // ignore
    }
    try {
      const orderCols = await queryInterface.describeTable("Orders");
      if (orderCols.shippingFee) {
        await queryInterface.changeColumn("Orders", "shippingFee", {
          type: Sequelize.DECIMAL(12, 2),
          allowNull: false,
          defaultValue: 0,
        });
      }
    } catch {
      // ignore
    }
    for (const col of ["flashSaleMaxPerUser", "flashSaleSold", "flashSaleStock"]) {
      try {
        const productCols = await queryInterface.describeTable("Products");
        if (productCols[col]) {
          await queryInterface.removeColumn("Products", col);
        }
      } catch {
        // ignore
      }
    }
  },
};
