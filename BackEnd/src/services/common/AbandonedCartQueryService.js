const db = require("../../models");
const { Op } = require("sequelize");

class AbandonedCartQueryService {
  async getLiveAbandonedCarts({ page = 1, limit = 15, minHours = 1, search = "" } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const safeHours = Math.max(0.5, Number(minHours) || 1);
    const cutoff = new Date(Date.now() - safeHours * 60 * 60 * 1000);

    const trimmedSearch = String(search || "").trim();
    const userWhere = { isActive: true };
    if (trimmedSearch) {
      const likeTerm = `%${trimmedSearch}%`;
      userWhere[Op.or] = [
        { username: { [Op.like]: likeTerm } },
        { email: { [Op.like]: likeTerm } },
      ];
    }

    const carts = await db.Cart.findAll({
      include: [
        {
          model: db.CartItem,
          as: "cartItems",
          required: true,
          where: { updatedAt: { [Op.lte]: cutoff } },
          include: [
            { model: db.Product, as: "product", attributes: ["id", "name", "slug", "basePrice", "image"] },
            { model: db.ProductVariant, as: "variant", attributes: ["id", "sku", "price", "salePrice"] },
          ],
        },
        {
          model: db.User,
          as: "user",
          required: true,
          where: userWhere,
          attributes: ["id", "username", "email", "phone"],
        },
      ],
      order: [["updatedAt", "DESC"]],
      limit: 200,
    });

    const cartIds = carts.map((c) => c.id);
    const logs = cartIds.length > 0
      ? await db.AbandonedCartLog.findAll({
          where: { cartId: { [Op.in]: cartIds } },
          order: [["sentAt", "DESC"]],
        })
      : [];

    const logMap = new Map();
    for (const log of logs) {
      const existing = logMap.get(log.cartId) || { count: 0, lastSentAt: null, recoveredOrderId: null };
      existing.count += 1;
      if (!existing.lastSentAt && log.sentAt) existing.lastSentAt = log.sentAt;
      if (!existing.recoveredOrderId && log.recoveredOrderId) existing.recoveredOrderId = log.recoveredOrderId;
      logMap.set(log.cartId, existing);
    }

    const nowMs = Date.now();
    let atRiskRevenue = 0;

    const mapped = carts.map((c) => {
      const plain = typeof c.get === "function" ? c.get({ plain: true }) : c;
      const items = (plain.cartItems || []).map((ci) => {
        const unitPrice = Number(ci.variant?.salePrice ?? ci.variant?.price ?? ci.product?.basePrice ?? 0);
        const qty = Math.max(1, Number(ci.quantity || 1));
        return {
          id: ci.id,
          productId: ci.productId,
          productName: ci.product?.name || `#${ci.productId}`,
          productSlug: ci.product?.slug || null,
          image: ci.product?.image || null,
          sku: ci.variant?.sku || null,
          quantity: qty,
          unitPrice,
          lineTotal: unitPrice * qty,
          updatedAt: ci.updatedAt,
        };
      });

      const cartValue = items.reduce((s, i) => s + i.lineTotal, 0);
      const itemCount = items.reduce((s, i) => s + i.quantity, 0);
      const oldestMs = Math.min(...items.map((i) => new Date(i.updatedAt || plain.updatedAt).getTime()));
      const idleHours = Math.max(1, Math.round((nowMs - oldestMs) / (60 * 60 * 1000)));
      const logInfo = logMap.get(plain.id) || { count: 0, lastSentAt: null, recoveredOrderId: null };

      atRiskRevenue += cartValue;

      return {
        cartId: plain.id,
        userId: plain.user?.id || plain.userId,
        user: plain.user || null,
        items,
        itemCount,
        cartValue: Math.round(cartValue),
        idleHours,
        reminderCount: logInfo.count,
        lastRemindedAt: logInfo.lastSentAt,
        updatedAt: plain.updatedAt,
      };
    });

    const totalItems = mapped.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / safeLimit));
    const paged = mapped.slice((safePage - 1) * safeLimit, safePage * safeLimit);

    return {
      errCode: 0,
      data: {
        items: paged,
        summary: {
          liveCartsCount: totalItems,
          atRiskRevenue: Math.round(atRiskRevenue),
        },
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems,
          totalPages,
        },
      },
    };
  }

  async getAbandonedCarts({ page = 1, limit = 20, status, search } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (status === "recovered") {
      where.recoveredOrderId = { [Op.ne]: null };
    } else if (status === "pending") {
      where.recoveredOrderId = null;
    }

    const trimmedSearch = String(search || "").trim();
    const userInclude = {
      model: db.User,
      as: "user",
      attributes: ["id", "username", "email", "phone"],
      required: Boolean(trimmedSearch),
    };
    if (trimmedSearch) {
      const likeTerm = `%${trimmedSearch}%`;
      userInclude.where = {
        [Op.or]: [
          { username: { [Op.like]: likeTerm } },
          { email: { [Op.like]: likeTerm } },
        ],
      };
    }

    const [{ rows, count }, totalCount, recoveredCount, recoveredLogs] = await Promise.all([
      db.AbandonedCartLog.findAndCountAll({
        where,
        limit: safeLimit,
        offset,
        order: [["sentAt", "DESC"]],
        include: [
          userInclude,
          { model: db.Cart, as: "cart", attributes: ["id", "updatedAt"], required: false },
        ],
      }),
      db.AbandonedCartLog.count(),
      db.AbandonedCartLog.count({ where: { recoveredOrderId: { [Op.ne]: null } } }),
      typeof db.AbandonedCartLog.findAll === "function"
        ? db.AbandonedCartLog.findAll({
            where: { recoveredOrderId: { [Op.ne]: null } },
            attributes: ["recoveredOrderId"],
            raw: true,
          })
        : Promise.resolve([]),
    ]);

    const recoveredOrderIds = Array.from(
      new Set((recoveredLogs || []).map((r) => r.recoveredOrderId).filter(Boolean)),
    );
    let recoveredRevenue = 0;
    if (recoveredOrderIds.length > 0 && db.Order?.sum) {
      recoveredRevenue = Number(
        (await db.Order.sum("totalPrice", { where: { id: { [Op.in]: recoveredOrderIds } } })) || 0,
      );
    }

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
          recoveredRevenue: Math.round(recoveredRevenue),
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
