const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const QRCode = require("qrcode");
const db = require("../../models");
const { getCache, setCache, deleteCache } = require("../../config/redis");
const { getUserProfileKey } = require("./AuthHelper");

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW = 1;
const ISSUER_NAME = "TIENTECH-Shop";
const JWT_ISSUER = process.env.JWT_ISSUER || "tientech-shop-api";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "tientech-shop-client";

const isStrictSecretEnv = () =>
  process.env.NODE_ENV === "production" || process.env.NODE_ENV === "staging";

const safeHexEqual = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const getEncryptionKey = () => {
  const raw =
    process.env.TWO_FACTOR_ENCRYPTION_KEY ||
    process.env.JWT_ACCESS_SECRET ||
    process.env.JWT_SECRET;
  if (!raw) {
    if (isStrictSecretEnv()) {
      throw new Error(
        "FATAL CONFIG ERROR: TWO_FACTOR_ENCRYPTION_KEY or JWT_ACCESS_SECRET is required in production/staging environment!"
      );
    }
    return crypto
      .createHash("sha256")
      .update("dev_2fa_encryption_key_do_not_use_in_prod")
      .digest();
  }
  return crypto.createHash("sha256").update(String(raw)).digest();
};

const getTempTokenSecret = () => {
  const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    if (isStrictSecretEnv()) {
      throw new Error(
        "FATAL CONFIG ERROR: JWT_ACCESS_SECRET is required in production/staging environment!"
      );
    }
    return "dev_local_access_secret_do_not_use_in_prod";
  }
  return secret;
};

const base32Encode = (buffer) => {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

const base32Decode = (base32Str) => {
  const clean = String(base32Str || "")
    .toUpperCase()
    .replace(/=+$/, "")
    .replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
};

const generateTotpAt = (secretBase32, counter) => {
  const key = base32Decode(secretBase32);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  counterBuf.writeUInt32BE(counter >>> 0, 4);

  const hmac = crypto.createHmac("sha1", key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
};

const verifyTotpToken = (secretBase32, token, timestampMs = Date.now()) => {
  const clean = String(token || "").trim();
  if (!/^\d{6}$/.test(clean)) return false;

  const currentStep = Math.floor(timestampMs / 1000 / TOTP_STEP_SECONDS);
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta++) {
    const expected = generateTotpAt(secretBase32, currentStep + delta);
    const a = Buffer.from(clean);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
};

const encryptSecret = (plainSecret) => {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plainSecret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
};

const decryptSecret = (cipherText) => {
  if (!cipherText || !String(cipherText).includes(":")) return null;
  const [ivHex, tagHex, dataHex] = String(cipherText).split(":");
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
};

const hashBackupCode = (code) =>
  crypto.createHash("sha256").update(String(code).toUpperCase().trim()).digest("hex");

const generateBackupCodes = (count = 8) => {
  const plainCodes = [];
  const hashedCodes = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
    plainCodes.push(formatted);
    hashedCodes.push(hashBackupCode(formatted));
  }
  return { plainCodes, hashedCodes };
};

class TwoFactorService {
  generateTempLoginToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role, scope: "2fa_pending" },
      getTempTokenSecret(),
      {
        algorithm: "HS256",
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        expiresIn: "5m",
        jwtid: crypto.randomUUID(),
      },
    );
  }

  verifyTempLoginToken(tempToken) {
    try {
      const decoded = jwt.verify(tempToken, getTempTokenSecret(), {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      if (decoded?.scope !== "2fa_pending" || !decoded?.id) return null;
      return decoded;
    } catch {
      return null;
    }
  }

  async setupTwoFactor(userId) {
    const user = await db.User.findByPk(userId);
    if (!user) return { errCode: 1, statusCode: 404, errMessage: "Người dùng không tồn tại." };
    if (user.twoFactorEnabled) {
      return { errCode: 2, statusCode: 400, errMessage: "Xác thực 2 lớp (2FA) đã được bật." };
    }

    const secret = base32Encode(crypto.randomBytes(20));
    const encryptedSecret = encryptSecret(secret);
    await user.update({ twoFactorSecret: encryptedSecret });

    const label = encodeURIComponent(`${ISSUER_NAME}:${user.email}`);
    const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER_NAME)}&digits=6&period=30`;
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    return {
      errCode: 0,
      errMessage: "Đã khởi tạo mã bí mật 2FA.",
      data: {
        secret,
        otpauthUrl,
        qrCodeDataUrl,
      },
    };
  }

  async enableTwoFactor(userId, code) {
    const user = await db.User.findByPk(userId);
    if (!user) return { errCode: 1, statusCode: 404, errMessage: "Người dùng không tồn tại." };
    if (user.twoFactorEnabled) {
      return { errCode: 2, statusCode: 400, errMessage: "2FA đã được kích hoạt trước đó." };
    }
    if (!user.twoFactorSecret) {
      return { errCode: 3, statusCode: 400, errMessage: "Vui lòng khởi tạo mã QR 2FA trước." };
    }

    const secret = decryptSecret(user.twoFactorSecret);
    if (!secret || !verifyTotpToken(secret, code)) {
      return { errCode: 4, statusCode: 400, errMessage: "Mã OTP không chính xác hoặc đã hết hạn." };
    }

    const { plainCodes, hashedCodes } = generateBackupCodes(8);
    await user.update({
      twoFactorEnabled: true,
      twoFactorBackupCodes: hashedCodes,
    });
    await deleteCache(getUserProfileKey(userId));

    return {
      errCode: 0,
      errMessage: "Đã kích hoạt xác thực 2 lớp (2FA) thành công.",
      data: { backupCodes: plainCodes },
    };
  }

  async disableTwoFactor(userId, { password, code }) {
    const user = await db.User.findByPk(userId);
    if (!user) return { errCode: 1, statusCode: 404, errMessage: "Người dùng không tồn tại." };
    if (!user.twoFactorEnabled) {
      return { errCode: 2, statusCode: 400, errMessage: "2FA hiện chưa được bật." };
    }

    if (user.password) {
      if (!password) {
        return { errCode: 3, statusCode: 400, errMessage: "Vui lòng nhập mật khẩu để tắt 2FA." };
      }
      const match = await bcrypt.compare(password, user.password);
      if (!match) {
        return { errCode: 3, statusCode: 401, errMessage: "Mật khẩu không chính xác." };
      }
    }

    const verified = await this.verifyUserTwoFactorCode(user, code);
    if (!verified) {
      return { errCode: 4, statusCode: 400, errMessage: "Mã OTP hoặc mã dự phòng không đúng." };
    }

    await user.update({
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorBackupCodes: null,
    });
    await deleteCache(getUserProfileKey(userId));

    return { errCode: 0, errMessage: "Đã tắt xác thực 2 lớp (2FA)." };
  }

  async verifyUserTwoFactorCode(user, rawCode) {
    const clean = String(rawCode || "").trim();
    if (!clean) return false;

    const replayKey = `2fa:used:${user.id}:${clean}`;
    const alreadyUsed = await getCache(replayKey);
    if (alreadyUsed) return false;

    const secret = decryptSecret(user.twoFactorSecret);
    if (secret && verifyTotpToken(secret, clean)) {
      await setCache(replayKey, "1", 90);
      return true;
    }

    // Fallback: Backup code check (constant-time + row-locked transaction to prevent concurrent replay)
    const hashedInput = hashBackupCode(clean);
    if (db.sequelize?.transaction && db.User?.findByPk && user.id) {
      const t = await db.sequelize.transaction();
      try {
        const lockedUser = await db.User.findByPk(user.id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        const storedCodes = Array.isArray(lockedUser?.twoFactorBackupCodes)
          ? lockedUser.twoFactorBackupCodes
          : [];
        const idx = storedCodes.findIndex((h) => safeHexEqual(h, hashedInput));
        if (idx === -1) {
          await t.rollback();
          return false;
        }
        const nextCodes = storedCodes.filter((_, i) => i !== idx);
        await lockedUser.update({ twoFactorBackupCodes: nextCodes }, { transaction: t });
        await t.commit();
        return true;
      } catch (err) {
        await t.rollback();
        throw err;
      }
    }

    const storedCodes = Array.isArray(user.twoFactorBackupCodes) ? user.twoFactorBackupCodes : [];
    const idx = storedCodes.findIndex((h) => safeHexEqual(h, hashedInput));
    if (idx !== -1) {
      const nextCodes = storedCodes.filter((_, i) => i !== idx);
      await user.update({ twoFactorBackupCodes: nextCodes });
      return true;
    }

    return false;
  }
}

module.exports = new TwoFactorService();
module.exports.verifyTotpToken = verifyTotpToken;
module.exports.generateTotpAt = generateTotpAt;
module.exports.base32Encode = base32Encode;
module.exports.hashBackupCode = hashBackupCode;
