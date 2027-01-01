"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class AuditLog extends Model {
    static associate(models) {
      AuditLog.belongsTo(models.User, { foreignKey: "adminId", as: "admin" });
      AuditLog.belongsTo(models.User, { foreignKey: "targetUserId", as: "targetUser" });
    }
  }

  AuditLog.init(
    {
      adminId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      targetUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      previousState: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      newState: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "SUCCESS",
      },
      reason: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      ipAddress: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      userAgent: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "AuditLog",
      tableName: "AuditLogs",
      timestamps: true,
      indexes: [
        { name: "idx_auditlogs_admin_created", fields: ["adminId", "createdAt"] },
        { name: "idx_auditlogs_target_created", fields: ["targetUserId", "createdAt"] },
        { name: "idx_auditlogs_action_created", fields: ["action", "createdAt"] },
      ],
      hooks: {
        beforeUpdate: () => {
          throw new Error("AUDIT_LOG_IMMUTABLE");
        },
        beforeDestroy: () => {
          throw new Error("AUDIT_LOG_IMMUTABLE");
        },
      },
    }
  );

  return AuditLog;
};
