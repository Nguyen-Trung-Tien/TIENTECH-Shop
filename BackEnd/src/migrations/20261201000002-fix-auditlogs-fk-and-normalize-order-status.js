"use strict";
const { tableExists, changeColumnIfExists } = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Preserve AuditLogs if an admin account is deleted (CASCADE -> SET NULL)
    if (await tableExists(queryInterface, "AuditLogs")) {
      const [constraints] = await queryInterface.sequelize.query(
        `SELECT CONSTRAINT_NAME
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'AuditLogs'
           AND COLUMN_NAME = 'adminId'
           AND REFERENCED_TABLE_NAME = 'Users';`
      );

      for (const row of constraints || []) {
        const fkName = row.CONSTRAINT_NAME || row.constraint_name;
        if (fkName) {
          await queryInterface.removeConstraint("AuditLogs", fkName).catch(() => {});
        }
      }

      await changeColumnIfExists(queryInterface, "AuditLogs", "adminId", {
        type: Sequelize.INTEGER,
        allowNull: true,
      });

      await queryInterface.addConstraint("AuditLogs", {
        fields: ["adminId"],
        type: "foreign key",
        name: "fk_auditlogs_admin_set_null",
        references: {
          table: "Users",
          field: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      }).catch(() => {});
    }

    // 2. Backfill legacy 'shipped' order status -> canonical 'shipping' (Expand-Contract: keep ENUM intact)
    if (await tableExists(queryInterface, "Orders")) {
      await queryInterface.sequelize.query(
        "UPDATE Orders SET status = 'shipping' WHERE status = 'shipped';"
      );
    }
  },

  async down() {
    // Non-destructive normalization migration: keep AuditLogs SET NULL protection intact.
  },
};
