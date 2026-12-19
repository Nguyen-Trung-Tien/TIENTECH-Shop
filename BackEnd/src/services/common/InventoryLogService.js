const db = require("../../models");
const { Op } = require("sequelize");

class InventoryLogService {
  async getInventoryLogs({ page = 1, limit = 20, reason, productId, search } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (reason && reason !== "all") {
      where.reason = reason;
    }
    if (productId) {
      where.productId = parseInt(productId, 10);
    }

    const productWhere = {};
    if (search && String(search).trim()) {
      productWhere.name = { [Op.like]: `%${String(search).trim()}%` };
    }

    const { rows, count } = await db.InventoryLog.findAndCountAll({
      where,
      limit: safeLimit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: db.Product,
          as: "product",
          attributes: ["id", "name", "slug", "totalStock"],
          where: Object.keys(productWhere).length ? productWhere : undefined,
          required: Object.keys(productWhere).length > 0,
        },
        {
          model: db.ProductVariant,
          as: "variant",
          attributes: ["id", "sku", "stock"],
          required: false,
        },
        {
          model: db.Order,
          as: "order",
          attributes: ["id", "orderCode"],
          required: false,
        },
      ],
    });

    const lowStockProducts = await db.Product.count({
      where: { isActive: true, totalStock: { [Op.lte]: 5 } },
    });

    return {
      errCode: 0,
      data: {
        items: rows,
        summary: { lowStockProducts },
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }

  async adjustStock({ productId, variantId = null, changeAmount, note }, actorId) {
    const delta = parseInt(changeAmount, 10);
    if (!Number.isFinite(delta) || delta === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "INVALID_STOCK_DELTA" };
    }

    const t = await db.sequelize.transaction();
    try {
      const product = await db.Product.findByPk(productId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!product) {
        await t.rollback();
        return { errCode: 2, statusCode: 404, errMessage: "PRODUCT_NOT_FOUND" };
      }

      let stockBefore;
      let stockAfter;

      if (variantId) {
        const variant = await db.ProductVariant.findOne({
          where: { id: variantId, productId },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (!variant) {
          await t.rollback();
          return { errCode: 3, statusCode: 404, errMessage: "VARIANT_NOT_FOUND" };
        }
        stockBefore = Number(variant.stock || 0);
        stockAfter = stockBefore + delta;
        if (stockAfter < 0) {
          await t.rollback();
          return { errCode: 4, statusCode: 400, errMessage: "INSUFFICIENT_STOCK" };
        }
        await variant.update({ stock: stockAfter }, { transaction: t });
        const nextTotal = Math.max(0, Number(product.totalStock || 0) + delta);
        await product.update({ totalStock: nextTotal }, { transaction: t });
      } else {
        stockBefore = Number(product.totalStock || 0);
        stockAfter = stockBefore + delta;
        if (stockAfter < 0) {
          await t.rollback();
          return { errCode: 4, statusCode: 400, errMessage: "INSUFFICIENT_STOCK" };
        }
        await product.update({ totalStock: stockAfter }, { transaction: t });
      }

      const log = await db.InventoryLog.create(
        {
          productId,
          variantId: variantId || null,
          orderId: null,
          changeAmount: delta,
          stockBefore,
          stockAfter,
          reason: "manual_adjustment",
          actorId: actorId || null,
          note: String(note || "").trim() || "Điều chỉnh tồn kho thủ công",
        },
        { transaction: t },
      );

      await t.commit();
      return { errCode: 0, errMessage: "STOCK_ADJUSTED", data: log };
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }
}

module.exports = new InventoryLogService();
