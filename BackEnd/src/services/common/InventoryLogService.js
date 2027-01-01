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
        const recomputedTotal =
          typeof db.ProductVariant.sum === "function"
            ? await db.ProductVariant.sum("stock", {
                where: { productId, isActive: true },
                transaction: t,
              })
            : Math.max(0, Number(product.totalStock || 0) + delta);
        await product.update({ totalStock: recomputedTotal || 0 }, { transaction: t });
      } else {
        if (product.hasVariants) {
          await t.rollback();
          return { errCode: 4, statusCode: 400, errMessage: "VARIANT_REQUIRED_FOR_PRODUCT" };
        }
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
      const { clearProductCache } = require("../product/productHelper");
      clearProductCache(product.categoryId).catch(() => {});
      return { errCode: 0, errMessage: "STOCK_ADJUSTED", data: log };
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }
  async getInventoryOverview() {
    const [
      totalProducts,
      activeProducts,
      outOfStockProducts,
      lowStockProducts,
      totalSkus,
      outOfStockSkus,
      lowStockSkus,
      productsWithVariants,
    ] = await Promise.all([
      db.Product.count(),
      db.Product.count({ where: { isActive: true } }),
      db.Product.count({ where: { isActive: true, totalStock: { [Op.lte]: 0 } } }),
      db.Product.count({ where: { isActive: true, totalStock: { [Op.gt]: 0, [Op.lte]: 5 } } }),
      db.ProductVariant.count(),
      db.ProductVariant.count({ where: { isActive: true, stock: { [Op.lte]: 0 } } }),
      db.ProductVariant.count({ where: { isActive: true, stock: { [Op.gt]: 0, [Op.lte]: 5 } } }),
      db.Product.findAll({
        attributes: ["id", "basePrice", "totalStock"],
        include: [
          {
            model: db.ProductVariant,
            as: "variants",
            where: { isActive: true },
            attributes: ["id", "price", "salePrice", "stock"],
            required: false,
          },
        ],
      }),
    ]);

    let totalUnitsInStock = 0;
    let estimatedInventoryValue = 0;

    for (const prod of productsWithVariants || []) {
      const variants = Array.isArray(prod.variants) ? prod.variants : [];
      if (variants.length > 0) {
        for (const v of variants) {
          const qty = Math.max(0, Number(v.stock || 0));
          const unitPrice = Number(v.salePrice ?? v.price ?? prod.basePrice ?? 0);
          totalUnitsInStock += qty;
          estimatedInventoryValue += qty * unitPrice;
        }
      } else {
        const qty = Math.max(0, Number(prod.totalStock || 0));
        const unitPrice = Number(prod.basePrice || 0);
        totalUnitsInStock += qty;
        estimatedInventoryValue += qty * unitPrice;
      }
    }

    return {
      errCode: 0,
      data: {
        totalProducts: Number(totalProducts || 0),
        activeProducts: Number(activeProducts || 0),
        outOfStockProducts: Number(outOfStockProducts || 0),
        lowStockProducts: Number(lowStockProducts || 0),
        totalSkus: Number(totalSkus || 0),
        outOfStockSkus: Number(outOfStockSkus || 0),
        lowStockSkus: Number(lowStockSkus || 0),
        totalUnitsInStock,
        estimatedInventoryValue: Math.round(estimatedInventoryValue),
      },
    };
  }

  async getStockSnapshot({
    page = 1,
    limit = 15,
    status = "all",
    search = "",
    sortBy = "stock_asc",
  } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const offset = (safePage - 1) * safeLimit;

    const where = {};
    if (status === "out_of_stock") {
      where.totalStock = { [Op.lte]: 0 };
    } else if (status === "low_stock") {
      where.totalStock = { [Op.gt]: 0, [Op.lte]: 5 };
    } else if (status === "alert") {
      where.totalStock = { [Op.lte]: 5 };
    } else if (status === "in_stock") {
      where.totalStock = { [Op.gt]: 5 };
    }

    const trimmedSearch = String(search || "").trim();
    if (trimmedSearch) {
      const likeTerm = `%${trimmedSearch}%`;
      const matchingVariants = await db.ProductVariant.findAll({
        attributes: ["productId"],
        where: { sku: { [Op.like]: likeTerm } },
        raw: true,
      });
      const variantProductIds = Array.from(
        new Set((matchingVariants || []).map((v) => v.productId).filter(Boolean)),
      );
      where[Op.or] = [
        { name: { [Op.like]: likeTerm } },
        { slug: { [Op.like]: likeTerm } },
        ...(variantProductIds.length > 0 ? [{ id: { [Op.in]: variantProductIds } }] : []),
      ];
    }

    let order = [
      ["totalStock", "ASC"],
      ["updatedAt", "DESC"],
    ];
    if (sortBy === "stock_desc") {
      order = [
        ["totalStock", "DESC"],
        ["updatedAt", "DESC"],
      ];
    } else if (sortBy === "updated_desc") {
      order = [["updatedAt", "DESC"]];
    }

    const { rows, count } = await db.Product.findAndCountAll({
      where,
      attributes: ["id", "name", "slug", "basePrice", "totalStock", "isActive", "updatedAt"],
      include: [
        {
          model: db.ProductVariant,
          as: "variants",
          attributes: ["id", "sku", "price", "salePrice", "stock", "attributeValues", "isActive"],
          required: false,
        },
      ],
      distinct: true,
      order,
      limit: safeLimit,
      offset,
    });

    const items = (rows || []).map((row) => {
      const plain = typeof row.get === "function" ? row.get({ plain: true }) : row;
      const variants = Array.isArray(plain.variants) ? plain.variants : [];
      let estimatedValue = 0;
      if (variants.length > 0) {
        for (const v of variants) {
          estimatedValue += Math.max(0, Number(v.stock || 0)) * Number(v.salePrice ?? v.price ?? plain.basePrice ?? 0);
        }
      } else {
        estimatedValue = Math.max(0, Number(plain.totalStock || 0)) * Number(plain.basePrice || 0);
      }
      return {
        ...plain,
        estimatedValue: Math.round(estimatedValue),
      };
    });

    return {
      errCode: 0,
      data: {
        items,
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }

  async batchAdjustStock({ items = [], note }, actorId) {
    if (!Array.isArray(items) || items.length === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "EMPTY_BATCH_ITEMS" };
    }

    const t = await db.sequelize.transaction();
    try {
      const logs = [];
      let totalDelta = 0;

      // Sort deterministically by (productId, variantId) to prevent deadlocks with concurrent checkout
      const sortedItems = [...items].sort((a, b) => {
        const pDiff = Number(a.productId || 0) - Number(b.productId || 0);
        if (pDiff !== 0) return pDiff;
        return Number(a.variantId || 0) - Number(b.variantId || 0);
      });

      for (const entry of sortedItems) {
        const productId = parseInt(entry.productId, 10);
        const variantId = entry.variantId ? parseInt(entry.variantId, 10) : null;
        const delta = parseInt(entry.changeAmount, 10);

        if (!Number.isFinite(productId) || !Number.isFinite(delta) || delta === 0) {
          await t.rollback();
          return { errCode: 1, statusCode: 400, errMessage: "INVALID_STOCK_DELTA" };
        }

        const product = await db.Product.findByPk(productId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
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
          const recomputedTotal =
            typeof db.ProductVariant.sum === "function"
              ? await db.ProductVariant.sum("stock", {
                  where: { productId, isActive: true },
                  transaction: t,
                })
              : Math.max(0, Number(product.totalStock || 0) + delta);
          await product.update({ totalStock: recomputedTotal || 0 }, { transaction: t });
        } else {
          if (product.hasVariants) {
            await t.rollback();
            return { errCode: 4, statusCode: 400, errMessage: "VARIANT_REQUIRED_FOR_PRODUCT" };
          }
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
            variantId,
            orderId: null,
            changeAmount: delta,
            stockBefore,
            stockAfter,
            reason: "manual_adjustment",
            actorId: actorId || null,
            note: String(note || "").trim() || "Nhập/điều chỉnh kho hàng loạt",
          },
          { transaction: t },
        );
        logs.push(log);
        totalDelta += delta;
      }

      await t.commit();
      return {
        errCode: 0,
        statusCode: 201,
        errMessage: "BATCH_STOCK_ADJUSTED",
        data: { count: logs.length, totalDelta, logs },
      };
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }
}

module.exports = new InventoryLogService();
