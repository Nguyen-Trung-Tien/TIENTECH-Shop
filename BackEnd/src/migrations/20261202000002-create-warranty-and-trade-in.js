"use strict";
const {
  createTableIfNotExists,
  dropTableIfExists,
  addIndexIfNotExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    await createTableIfNotExists(queryInterface, "WarrantyRecords", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      orderItemId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "OrderItems", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      orderId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "Orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      serialOrImei: {
        type: Sequelize.STRING(120),
        allowNull: false,
        unique: true,
      },
      warrantyMonths: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 12,
      },
      activatedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      expiresAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM("active", "expired", "in_repair", "replaced", "void"),
        allowNull: false,
        defaultValue: "active",
      },
      claimHistory: {
        type: Sequelize.JSON,
        allowNull: true,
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

    await addIndexIfNotExists(queryInterface, "WarrantyRecords", ["userId", "status"], {
      name: "idx_warranty_user_status",
    });
    await addIndexIfNotExists(queryInterface, "WarrantyRecords", ["orderId"], {
      name: "idx_warranty_order",
    });

    await createTableIfNotExists(queryInterface, "TradeInRequests", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      requestCode: {
        type: Sequelize.STRING(40),
        allowNull: false,
        unique: true,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      customerName: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      customerPhone: {
        type: Sequelize.STRING(30),
        allowNull: false,
      },
      deviceCategory: {
        type: Sequelize.STRING(60),
        allowNull: false,
      },
      deviceModel: {
        type: Sequelize.STRING(160),
        allowNull: false,
      },
      storageCapacity: {
        type: Sequelize.STRING(60),
        allowNull: true,
      },
      conditionGrade: {
        type: Sequelize.ENUM("like_new", "good", "fair", "damaged"),
        allowNull: false,
        defaultValue: "good",
      },
      conditionNotes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      images: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      estimatedMinPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      estimatedMaxPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      finalOfferPrice: {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
      },
      aiAssessment: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      targetProductId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      status: {
        type: Sequelize.ENUM("pending", "quoted", "accepted", "completed", "rejected"),
        allowNull: false,
        defaultValue: "pending",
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

    await addIndexIfNotExists(queryInterface, "TradeInRequests", ["status", "createdAt"], {
      name: "idx_tradein_status_created",
    });
    await addIndexIfNotExists(queryInterface, "TradeInRequests", ["userId", "createdAt"], {
      name: "idx_tradein_user_created",
    });
  },

  async down(queryInterface) {
    await dropTableIfExists(queryInterface, "TradeInRequests");
    await dropTableIfExists(queryInterface, "WarrantyRecords");
  },
};
