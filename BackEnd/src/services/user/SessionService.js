const { Op } = require("sequelize");
const db = require("../../models");
const { hashToken, getTokenExpiryDate, getRefreshTokenKey } = require("./AuthHelper");
const { deleteCache } = require("../../config/redis");

const parseDeviceName = (userAgent = "") => {
  const ua = String(userAgent);
  let browser = "Trình duyệt";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  let os = "Thiết bị";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS|Macintosh/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad/i.test(ua)) os = "iOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} trên ${os}`;
};

const extractClientIp = (req) => {
  const forwarded = req?.headers?.["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim().slice(0, 64);
  return String(req?.ip || req?.socket?.remoteAddress || "").slice(0, 64) || null;
};

class SessionService {
  async createSession({ userId, refreshToken, req }) {
    if (!db.UserSession || !userId || !refreshToken) return null;
    try {
      const userAgent = String(req?.headers?.["user-agent"] || "").slice(0, 500);
      return await db.UserSession.create({
        userId,
        refreshTokenHash: hashToken(refreshToken),
        deviceName: parseDeviceName(userAgent),
        userAgent: userAgent || null,
        ipAddress: extractClientIp(req),
        lastActiveAt: new Date(),
        expiresAt: getTokenExpiryDate(refreshToken),
      });
    } catch {
      return null;
    }
  }

  async rotateSessionRefreshToken(oldRefreshToken, newRefreshToken) {
    if (!db.UserSession || !oldRefreshToken || !newRefreshToken) return;
    try {
      const oldHash = hashToken(oldRefreshToken);
      const newHash = hashToken(newRefreshToken);
      await db.UserSession.update(
        {
          refreshTokenHash: newHash,
          lastActiveAt: new Date(),
          expiresAt: getTokenExpiryDate(newRefreshToken),
        },
        { where: { refreshTokenHash: oldHash, revokedAt: null } },
      );
    } catch {
      // Non-blocking
    }
  }

  async revokeByRefreshToken(refreshToken) {
    if (!db.UserSession || !refreshToken) return;
    try {
      await db.UserSession.update(
        { revokedAt: new Date() },
        { where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null } },
      );
    } catch {
      // Non-blocking
    }
  }

  async listUserSessions(userId, currentRefreshToken = null) {
    if (!db.UserSession) return { errCode: 0, data: [] };
    const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;
    const rows = await db.UserSession.findAll({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { [Op.gt]: new Date() },
      },
      order: [["lastActiveAt", "DESC"]],
      attributes: ["id", "deviceName", "ipAddress", "lastActiveAt", "expiresAt", "createdAt", "refreshTokenHash"],
    });

    const data = rows.map((row) => ({
      id: row.id,
      deviceName: row.deviceName,
      ipAddress: row.ipAddress,
      lastActiveAt: row.lastActiveAt,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
      isCurrent: Boolean(currentHash && row.refreshTokenHash === currentHash),
    }));

    return { errCode: 0, data };
  }

  async revokeSession(userId, sessionId) {
    if (!db.UserSession) return { errCode: 0, errMessage: "OK" };
    const session = await db.UserSession.findOne({
      where: { id: sessionId, userId, revokedAt: null },
    });
    if (!session) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên đăng nhập." };
    }

    await session.update({ revokedAt: new Date() });

    // If this session matches the active user refreshTokenHash, force tokenVersion bump so its access token is invalidated too
    const user = await db.User.findByPk(userId);
    if (user && user.refreshTokenHash === session.refreshTokenHash) {
      await db.User.increment("tokenVersion", { by: 1, where: { id: userId } });
      await user.update({ refreshTokenHash: null, refreshTokenExpiresAt: null });
      await deleteCache(getRefreshTokenKey(userId));
    }

    return { errCode: 0, errMessage: "Đã đăng xuất thiết bị thành công." };
  }

  async revokeOtherSessions(userId, currentRefreshToken = null) {
    if (!db.UserSession) return { errCode: 0, errMessage: "OK" };
    const currentHash = currentRefreshToken ? hashToken(currentRefreshToken) : null;
    const where = { userId, revokedAt: null };
    if (currentHash) {
      where.refreshTokenHash = { [Op.ne]: currentHash };
    }
    const [count] = await db.UserSession.update({ revokedAt: new Date() }, { where });
    return {
      errCode: 0,
      errMessage: `Đã đăng xuất ${count} thiết bị khác.`,
      data: { revokedCount: count },
    };
  }
}

module.exports = new SessionService();
