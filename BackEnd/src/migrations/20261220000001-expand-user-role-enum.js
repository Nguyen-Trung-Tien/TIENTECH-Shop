"use strict";

const EXPANDED_ROLES = [
  "customer",
  "admin",
  "root",
  "manager",
  "sales",
  "support",
  "warehouse",
  "content",
];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("Users", "role", {
      type: Sequelize.ENUM(...EXPANDED_ROLES),
      allowNull: false,
      defaultValue: "customer",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("Users", "role", {
      type: Sequelize.ENUM("customer", "admin", "root"),
      allowNull: false,
      defaultValue: "customer",
    });
  },
};
