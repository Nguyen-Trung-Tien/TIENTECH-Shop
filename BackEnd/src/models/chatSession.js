"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ChatSession extends Model {
    static associate(models) {
      ChatSession.belongsTo(models.User, { foreignKey: "userId", as: "user" });
      ChatSession.belongsTo(models.User, { foreignKey: "assignedAdminId", as: "assignedAdmin" });
      ChatSession.hasMany(models.ChatMessage, {
        foreignKey: "sessionId",
        as: "messages",
        onDelete: "CASCADE",
      });
    }
  }

  ChatSession.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: { type: DataTypes.INTEGER, allowNull: true },
      guestToken: { type: DataTypes.STRING(120), allowNull: true },
      customerName: { type: DataTypes.STRING(120), allowNull: true },
      assignedAdminId: { type: DataTypes.INTEGER, allowNull: true },
      status: {
        type: DataTypes.ENUM("ai", "waiting_agent", "active_agent", "closed"),
        allowNull: false,
        defaultValue: "waiting_agent",
      },
      aiContextSummary: { type: DataTypes.TEXT, allowNull: true },
      lastMessageAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      sequelize,
      modelName: "ChatSession",
      tableName: "ChatSessions",
      timestamps: true,
    }
  );

  return ChatSession;
};
