const pino = require("pino");

const isTest = process.env.NODE_ENV === "test";
const isDev = process.env.NODE_ENV === "development";

const logger = pino({
  level: isTest ? "silent" : process.env.LOG_LEVEL || (isDev ? "debug" : "info"),
  redact: {
    paths: [
      "password",
      "authorization",
      "cookie",
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "req.body.currentPassword",
      "req.body.newPassword",
      "req.body.token",
      "req.body.otp",
      "req.body.twoFactorCode",
      "*.password",
      "*.secret",
      "*.twoFactorSecret",
      "*.refreshToken",
    ],
    censor: "[REDACTED]",
  },
  base: {
    service: "tientech-backend",
    env: process.env.NODE_ENV || "development",
  },
});

module.exports = logger;
