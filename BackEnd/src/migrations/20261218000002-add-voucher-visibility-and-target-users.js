"use strict";
const {
  addColumnIfNotExists,
  removeColumnIfExists,
} = require("../utils/migrationHelper");

module.exports = {
  async up(queryInterface, Sequelize) {
    await addColumnIfNotExists(queryInterface, "Vouchers", "isPublic", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });

    await addColumnIfNotExists(queryInterface, "Vouchers", "targetUserIds", {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: null,
    });
  },

  async down(queryInterface) {
    await removeColumnIfExists(queryInterface, "Vouchers", "targetUserIds");
    await removeColumnIfExists(queryInterface, "Vouchers", "isPublic");
  },
};
