const db = require("../../models");
const { Op } = require("sequelize");

class AbandonedCartQueryService {
  async getAbandonedCarts({ page = 1, limit = 20, status } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (status === "recovered") {
      where.recoveredOrderId = { [Op.ne]: null };
    } else if (status === "pending") {
      where.recoveredOrderId = null;
    }

    const [{ rows, count }, totalCount, recoveredCount] = await Promise.all([
      db.AbandonedCartLog.findAndCountAll({
        where,
        limit: safeLimit,
        offset,
        order: [["sentAt", "DESC"]],
        include: [
          { model: db.User, as: "user", attributes: ["id", "username", "email", "phone"], required: false },
          { model: db.Cart, as: "cart", attributes: ["id", "updatedAt"], required: false },
        ],
      }),
      db.AbandonedCartLog.count(),
      db.AbandonedCartLog.count({ where: { recoveredOrderId: { [Op.ne]: null } } }),
    ]);

    const recoveryRate = totalCount > 0 ? Math.round((recoveredCount / totalCount) * 100) : 0;

    return {
      errCode: 0,
      data: {
        items: rows,
        summary: {
          totalCount,
          recoveredCount,
          pendingCount: Math.max(0, totalCount - recoveredCount),
          recoveryRate,
        },
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }

  async deleteAbandonedCartLog(id, adminId) {
    const log = await db.AbandonedCartLog.findByPk(id);
    if (!log) {
      return { errCode: 1, statusCode: 404, errMessage: "ABANDONED_CART_LOG_NOT_FOUND" };
    }
    const snapshot = { id: log.id, cartId: log.cartId, userId: log.userId };
    await log.destroy();
    if (db.AuditLog) {
      await db.AuditLog.create({
        adminId: adminId || null,
        targetUserId: log.userId || null,
        action: "ABANDONED_CART_LOG_DELETE",
        previousState: snapshot,
        newState: null,
        status: "SUCCESS",
      }).catch(() => {});
    }
    return { errCode: 0, data: { id: snapshot.id } };
  }
}

module.exports = new AbandonedCartQueryService();
