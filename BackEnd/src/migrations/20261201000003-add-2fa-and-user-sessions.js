"use strict";
const {
  createTableIfNotExists,
  dropTableIfExists,
  addColumnIfNotExists,
  removeColumnIfExists,
  addIndexIfNotExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    await addColumnIfNotExists(queryInterface, "Users", "twoFactorEnabled", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await addColumnIfNotExists(queryInterface, "Users", "twoFactorSecret", {
      type: Sequelize.STRING(512),
      allowNull: true,
    });
    await addColumnIfNotExists(queryInterface, "Users", "twoFactorBackupCodes", {
      type: Sequelize.JSON,
      allowNull: true,
    });

    await createTableIfNotExists(queryInterface, "UserSessions", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "Users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      refreshTokenHash: {
        type: Sequelize.STRING(128),
        allowNull: false,
      },
      deviceName: {
        type: Sequelize.STRING(160),
        allowNull: true,
      },
      userAgent: {
        type: Sequelize.STRING(512),
        allowNull: true,
      },
      ipAddress: {
        type: Sequelize.STRING(64),
        allowNull: true,
      },
      lastActiveAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      expiresAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      revokedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });

    await addIndexIfNotExists(queryInterface, "UserSessions", ["userId", "revokedAt", "expiresAt"], {
      name: "idx_usersessions_user_active",
    });
    await addIndexIfNotExists(queryInterface, "UserSessions", ["refreshTokenHash"], {
      name: "idx_usersessions_refresh_hash",
    });
  },

  async down(queryInterface) {
    await dropTableIfExists(queryInterface, "UserSessions");
    await removeColumnIfExists(queryInterface, "Users", "twoFactorBackupCodes");
    await removeColumnIfExists(queryInterface, "Users", "twoFactorSecret");
    await removeColumnIfExists(queryInterface, "Users", "twoFactorEnabled");
  },
};
