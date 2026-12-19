const db = require("../../models");
const { Op } = require("sequelize");

class AuditLogService {
  async getAuditLogs({ page = 1, limit = 25, action, status, search } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (action && action !== "all") {
      where.action = action;
    }
    if (status && status !== "all") {
      where.status = status;
    }
    if (search && String(search).trim()) {
      const q = `%${String(search).trim()}%`;
      where[Op.or] = [
        { action: { [Op.like]: q } },
        { reason: { [Op.like]: q } },
        { ipAddress: { [Op.like]: q } },
      ];
    }

    const { rows, count } = await db.AuditLog.findAndCountAll({
      where,
      limit: safeLimit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        { model: db.User, as: "admin", attributes: ["id", "username", "email"], required: false },
        { model: db.User, as: "targetUser", attributes: ["id", "username", "email"], required: false },
      ],
    });

    return {
      errCode: 0,
      data: {
        items: rows,
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }
}

module.exports = new AuditLogService();
