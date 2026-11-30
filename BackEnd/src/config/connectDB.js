const isProduction = process.env.NODE_ENV === "production";

const db = require("../models");
const { runPendingMigrations } = require("./autoMigrate");
const logger = require("../utils/logger");

let connectDB = async () => {
  try {
    await db.sequelize.authenticate();
    logger.info(
      `Database connected successfully (${isProduction ? "Production" : "Development"})`,
    );

    // Auto-run pending migrations on server boot (Render + TiDB Cloud)
    if (!process.env.NODE_ENV || process.env.NODE_ENV !== "test") {
      await runPendingMigrations().catch((mErr) => {
        logger.warn({ err: mErr?.message || mErr }, "[connectDB] Auto-migration warning");
      });
    }
  } catch (error) {
    logger.error({ err: error }, "Unable to connect to database");
  }
};

module.exports = connectDB;
