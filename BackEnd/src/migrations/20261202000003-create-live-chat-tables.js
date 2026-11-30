"use strict";
const {
  createTableIfNotExists,
  dropTableIfExists,
  addIndexIfNotExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    await createTableIfNotExists(queryInterface, "ChatSessions", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      guestToken: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      customerName: {
        type: Sequelize.STRING(120),
        allowNull: true,
      },
      assignedAdminId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      status: {
        type: Sequelize.ENUM("ai", "waiting_agent", "active_agent", "closed"),
        allowNull: false,
        defaultValue: "waiting_agent",
      },
      aiContextSummary: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      lastMessageAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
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

    await addIndexIfNotExists(queryInterface, "ChatSessions", ["status", "lastMessageAt"], {
      name: "idx_chatsessions_status_lastmsg",
    });
    await addIndexIfNotExists(queryInterface, "ChatSessions", ["userId", "status"], {
      name: "idx_chatsessions_user_status",
    });

    await createTableIfNotExists(queryInterface, "ChatMessages", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      sessionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: "ChatSessions", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      senderRole: {
        type: Sequelize.ENUM("user", "ai", "agent", "system"),
        allowNull: false,
      },
      senderId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      attachments: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      isRead: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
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

    await addIndexIfNotExists(queryInterface, "ChatMessages", ["sessionId", "createdAt"], {
      name: "idx_chatmessages_session_created",
    });
  },

  async down(queryInterface) {
    await dropTableIfExists(queryInterface, "ChatMessages");
    await dropTableIfExists(queryInterface, "ChatSessions");
  },
};
