const isProduction = process.env.NODE_ENV === "production";

const db = require("../models");
const logger = require("../utils/logger");

let connectDB = async () => {
  try {
    await db.sequelize.authenticate();
    logger.info(
      `Database connected successfully (${isProduction ? "Production" : "Development"})`,
    );
  } catch (error) {
    logger.error({ err: error }, "Unable to connect to database");
  }
};

module.exports = connectDB;
