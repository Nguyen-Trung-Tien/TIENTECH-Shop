const jwt = require("jsonwebtoken");
const crypto = require("crypto");
require("dotenv").config();

const JWT_ISSUER = process.env.JWT_ISSUER || "tientech-shop-api";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "tientech-shop-client";
const JWT_VERIFY_OPTIONS = {
  algorithms: ["HS256"],
  issuer: JWT_ISSUER,
  audience: JWT_AUDIENCE,
};

const getAccessSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "test") {
      return "test_access_secret_for_jest_suite_only_32c";
    }
    throw new Error("FATAL CONFIG ERROR: JWT_ACCESS_SECRET or JWT_SECRET is required!");
  }
  return secret;
};

const getRefreshSecret = () => {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "test") {
      return "test_refresh_secret_for_jest_suite_only_32c";
    }
    throw new Error("FATAL CONFIG ERROR: JWT_REFRESH_SECRET or JWT_SECRET is required!");
  }
  return secret;
};

// Tạo Access Token
const generateAccessToken = (payload) => {
  return jwt.sign(payload, getAccessSecret(), {
    algorithm: "HS256",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    jwtid: crypto.randomUUID(),
    expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m",
  });
};

// Tạo Refresh Token
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, getRefreshSecret(), {
    algorithm: "HS256",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    jwtid: crypto.randomUUID(),
    expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d",
  });
};

// Verify Access Token (Basic)
const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, getAccessSecret(), JWT_VERIFY_OPTIONS);
  } catch (_e) {
    return null;
  }
};

// Verify Access Token (Detailed with expiration & error check)
const verifyAccessTokenDetailed = (token) => {
  try {
    const decoded = jwt.verify(token, getAccessSecret(), JWT_VERIFY_OPTIONS);
    return { valid: true, expired: false, decoded };
  } catch (e) {
    if (e.name === "TokenExpiredError") {
      return { valid: false, expired: true, error: e };
    }
    return { valid: false, expired: false, error: e };
  }
};

const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, getRefreshSecret(), JWT_VERIFY_OPTIONS);
  } catch (_e) {
    return null;
  }
};

const verifyRefreshTokenDetailed = (token) => {
  try {
    const decoded = jwt.verify(token, getRefreshSecret(), JWT_VERIFY_OPTIONS);
    return { valid: true, expired: false, decoded };
  } catch (e) {
    if (e.name === "TokenExpiredError") {
      return { valid: false, expired: true, error: e };
    }
    return { valid: false, expired: false, error: e };
  }
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyAccessTokenDetailed,
  verifyRefreshToken,
  verifyRefreshTokenDetailed,
};
