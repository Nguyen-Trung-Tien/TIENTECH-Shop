"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class ChatMessage extends Model {
    static associate(models) {
      ChatMessage.belongsTo(models.ChatSession, {
        foreignKey: "sessionId",
        as: "session",
        onDelete: "CASCADE",
      });
    }
  }

  ChatMessage.init(
    {
      sessionId: { type: DataTypes.UUID, allowNull: false },
      senderRole: {
        type: DataTypes.ENUM("user", "ai", "agent", "system"),
        allowNull: false,
      },
      senderId: { type: DataTypes.INTEGER, allowNull: true },
      content: { type: DataTypes.TEXT, allowNull: false },
      attachments: { type: DataTypes.JSON, allowNull: true },
      isRead: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      sequelize,
      modelName: "ChatMessage",
      tableName: "ChatMessages",
      timestamps: true,
    }
  );

  return ChatMessage;
};
