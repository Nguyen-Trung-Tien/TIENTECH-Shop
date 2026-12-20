"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Order, {
        foreignKey: "userId",
        as: "orders",
        onDelete: "CASCADE",
      });
      User.hasOne(models.Cart, {
        foreignKey: "userId",
        as: "cart",
        onDelete: "CASCADE",
      });
      User.hasMany(models.Review, {
        foreignKey: "userId",
        as: "reviews",
        onDelete: "CASCADE",
      });

      User.hasMany(models.ReviewReply, {
        foreignKey: "userId",
        as: "reviewReplies",
        onDelete: "CASCADE",
      });

      User.hasMany(models.Payment, {
        foreignKey: "userId",
        as: "payments",
        onDelete: "SET NULL",
      });

      User.hasMany(models.UserAddress, {
        foreignKey: "userId",
        as: "addresses",
        onDelete: "CASCADE",
      });
      User.hasMany(models.Wishlist, {
        foreignKey: "userId",
        as: "wishlistItems",
        onDelete: "CASCADE",
      });
      User.hasMany(models.Notification, {
        foreignKey: "userId",
        as: "notifications",
        onDelete: "CASCADE",
      });
      User.hasMany(models.VoucherUsage, {
        foreignKey: "userId",
        as: "voucherUsages",
        onDelete: "CASCADE",
      });
      User.hasMany(models.ReviewLike, {
        foreignKey: "userId",
        as: "reviewLikes",
        onDelete: "CASCADE",
      });
      if (models.AuditLog) {
        User.hasMany(models.AuditLog, {
          foreignKey: "adminId",
          as: "adminAuditLogs",
          onDelete: "SET NULL",
        });
        User.hasMany(models.AuditLog, {
          foreignKey: "targetUserId",
          as: "targetAuditLogs",
          onDelete: "CASCADE",
        });
      }
      if (models.ContactTicket) {
        User.hasMany(models.ContactTicket, {
          foreignKey: "userId",
          as: "contactTickets",
          onDelete: "SET NULL",
        });
      }
      if (models.UserSession) {
        User.hasMany(models.UserSession, {
          foreignKey: "userId",
          as: "sessions",
          onDelete: "CASCADE",
        });
      }
    }
  }

  User.init(
    {
      username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { len: [3, 50] },
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      phone: { type: DataTypes.STRING, allowNull: true },
      address: { type: DataTypes.STRING, allowNull: true },
      password: { type: DataTypes.STRING, allowNull: true },
      role: {
        type: DataTypes.ENUM("customer", "admin", "root", "manager", "sales", "support", "warehouse", "content"),
        defaultValue: "customer",
      },
      avatar: { type: DataTypes.STRING, allowNull: true },
      points: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      rank: {
        type: DataTypes.ENUM("Bronze", "Silver", "Gold", "Platinum"),
        defaultValue: "Bronze",
        allowNull: false,
      },
      googleId: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      provider: {
        type: DataTypes.STRING,
        defaultValue: "local",
        allowNull: false,
      },
      resetToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      resetTokenExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      refreshTokenHash: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      refreshTokenExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isActive: { type: DataTypes.BOOLEAN, defaultValue: false },
      receiveEmail: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false,
      },
      verificationToken: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      verificationTokenExpiresAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      tokenVersion: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        allowNull: false,
      },
      twoFactorEnabled: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        allowNull: false,
      },
      twoFactorSecret: {
        type: DataTypes.STRING(512),
        allowNull: true,
      },
      twoFactorBackupCodes: {
        type: DataTypes.JSON,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "Users",
      timestamps: true,
      paranoid: true,
      deletedAt: "deletedAt",
    }
  );

  return User;
};
