"use strict";

const bcrypt = require("bcryptjs");
const db = require("../models");

const DEFAULT_SEED_USERS = [
  {
    username: "seed_customer",
    email: "customer.seed@tientech.local",
    role: "customer",
    isActive: true,
    isEmailVerified: true,
    rank: "Bronze",
  },
  {
    username: "seed_admin",
    email: "admin.seed@tientech.local",
    role: "admin",
    isActive: true,
    isEmailVerified: true,
    rank: "Gold",
  },
  {
    username: "seed_root",
    email: "root.seed@tientech.local",
    role: "root",
    isActive: true,
    isEmailVerified: true,
    rank: "Platinum",
  },
];

module.exports = {
  async up() {
    const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || "TienTech@2026";
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    for (const seedUser of DEFAULT_SEED_USERS) {
      await db.User.findOrCreate({
        where: { email: seedUser.email },
        defaults: {
          ...seedUser,
          password: passwordHash,
          provider: "local",
        },
        paranoid: false,
      });
    }
  },

  async down() {
    await db.User.destroy({
      where: {
        email: DEFAULT_SEED_USERS.map((u) => u.email),
      },
      force: true,
    });
  },
};
