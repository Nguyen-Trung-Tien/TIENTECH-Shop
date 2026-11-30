const db = require("../../models");
const NotificationService = require("../notification/NotificationService");
const { sendEmailAsync } = require("../common/EmailService");
const logger = require("../../utils/logger");

class ProductAlertService {
  async subscribe(userId, { productId, variantId = null, alertType, targetPrice = null }) {
    const product = await db.Product.findByPk(productId, {
      attributes: ["id", "name", "slug", "basePrice", "totalStock"],
    });
    if (!product) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy sản phẩm." };
    }

    const existing = await db.ProductAlert.findOne({
      where: {
        userId,
        productId,
        variantId: variantId || null,
        alertType,
      },
    });

    if (existing) {
      await existing.update({
        isActive: true,
        targetPrice: alertType === "price_drop" ? (targetPrice ?? existing.targetPrice) : null,
        triggeredAt: null,
      });
      return {
        errCode: 0,
        errMessage: "Đã cập nhật đăng ký nhận thông báo sản phẩm.",
        data: existing,
      };
    }

    const created = await db.ProductAlert.create({
      userId,
      productId,
      variantId: variantId || null,
      alertType,
      targetPrice: alertType === "price_drop" ? targetPrice : null,
      isActive: true,
    });

    return {
      errCode: 0,
      errMessage:
        alertType === "price_drop"
          ? "Đã đăng ký nhận thông báo khi sản phẩm giảm giá!"
          : "Đã đăng ký nhận thông báo khi sản phẩm có hàng lại!",
      data: created,
    };
  }

  async getMyAlerts(userId) {
    const alerts = await db.ProductAlert.findAll({
      where: { userId, isActive: true },
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: db.Product,
          as: "product",
          attributes: ["id", "name", "slug", "basePrice", "discount", "totalStock", "isFlashSale", "flashSalePrice"],
        },
        {
          model: db.ProductVariant,
          as: "variant",
          attributes: ["id", "sku", "price", "stock"],
        },
      ],
    });
    return { errCode: 0, data: alerts };
  }

  async unsubscribe(userId, alertId) {
    const deleted = await db.ProductAlert.destroy({
      where: { id: alertId, userId },
    });
    if (!deleted) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy đăng ký thông báo." };
    }
    return { errCode: 0, errMessage: "Đã hủy đăng ký nhận thông báo." };
  }

  async processPendingAlerts(io = null) {
    const activeAlerts = await db.ProductAlert.findAll({
      where: { isActive: true },
      include: [
        {
          model: db.Product,
          as: "product",
          attributes: ["id", "name", "slug", "basePrice", "discount", "totalStock", "isFlashSale", "flashSalePrice"],
        },
        {
          model: db.ProductVariant,
          as: "variant",
          attributes: ["id", "price", "stock"],
        },
        {
          model: db.User,
          as: "user",
          attributes: ["id", "email", "username", "receiveEmail", "isActive"],
        },
      ],
      limit: 200,
    });

    let triggeredCount = 0;

    for (const alert of activeAlerts) {
      const product = alert.product;
      const user = alert.user;
      if (!product || !user || !user.isActive) continue;

      const stock = alert.variant ? Number(alert.variant.stock || 0) : Number(product.totalStock || 0);
      const rawPrice = alert.variant ? Number(alert.variant.price || 0) : Number(product.basePrice || 0);
      const effectivePrice =
        product.isFlashSale && product.flashSalePrice
          ? Number(product.flashSalePrice)
          : rawPrice * (1 - Number(product.discount || 0) / 100);

      let shouldTrigger = false;
      let title = "";
      let message = "";

      if (alert.alertType === "back_in_stock" && stock > 0) {
        shouldTrigger = true;
        title = "Sản phẩm đã có hàng trở lại!";
        message = `${product.name} hiện đã có hàng trở lại (${stock} sản phẩm). Đặt mua ngay kẻo hết!`;
      } else if (alert.alertType === "price_drop") {
        const target = alert.targetPrice ? Number(alert.targetPrice) : rawPrice * 0.95;
        if (effectivePrice <= target) {
          shouldTrigger = true;
          title = "Sản phẩm đang giảm giá sâu!";
          message = `${product.name} vừa giảm xuống còn ${Math.round(effectivePrice).toLocaleString("vi-VN")}đ.`;
        }
      }

      if (!shouldTrigger) continue;

      try {
        await alert.update({ isActive: false, triggeredAt: new Date() });

        await NotificationService.createNotification(
          {
            userId: user.id,
            title,
            message,
            type: "promotion",
            link: `/product/${product.slug || product.id}`,
          },
          io
        ).catch(() => {});

        if (io) {
          io.to(`user_${user.id}`).emit("product_alert_triggered", {
            alertId: alert.id,
            productId: product.id,
            alertType: alert.alertType,
            title,
            message,
          });
        }

        if (user.receiveEmail && user.email) {
          sendEmailAsync({
            to: user.email,
            subject: `[TIENTECH] ${title}`,
            html: `<p>Xin chào <strong>${user.username || "Quý khách"}</strong>,</p><p>${message}</p>`,
          }).catch(() => {});
        }
        triggeredCount++;
      } catch (err) {
        logger.warn({ err: err?.message, alertId: alert.id }, "ProductAlert trigger error");
      }
    }

    return { triggeredCount, scanned: activeAlerts.length };
  }
}

module.exports = new ProductAlertService();
