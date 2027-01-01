const crypto = require("crypto");
const { Op } = require("sequelize");
const db = require("../../models");
const NotificationService = require("../notification/NotificationService");
const { sendEmailAsync } = require("../common/EmailService");
const logger = require("../../utils/logger");

const STAGE_1_DELAY_MS = 2 * 60 * 60 * 1000; // 2 hours
const STAGE_2_DELAY_MS = 24 * 60 * 60 * 1000; // 24 hours

class AbandonedCartRecoveryService {
  async scanAndNotify(io = null) {
    const now = Date.now();
    const cutoff2h = new Date(now - STAGE_1_DELAY_MS);
    const cutoff24h = new Date(now - STAGE_2_DELAY_MS);

    const carts = await db.Cart.findAll({
      include: [
        {
          model: db.CartItem,
          as: "cartItems",
          required: true,
          where: { updatedAt: { [Op.lte]: cutoff2h } },
          include: [{ model: db.Product, as: "product", attributes: ["id", "name", "slug"] }],
        },
        {
          model: db.User,
          as: "user",
          required: true,
          where: { isActive: true },
          attributes: ["id", "email", "username", "receiveEmail"],
        },
      ],
      limit: 100,
    });

    let sentCount = 0;

    for (const cart of carts) {
      const user = cart.user;
      const items = cart.cartItems || [];
      if (!user || items.length === 0) continue;

      const oldestItemTime = Math.min(...items.map((i) => new Date(i.updatedAt).getTime()));
      const stage = oldestItemTime <= cutoff24h.getTime() ? 2 : 1;

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const alreadySent = await db.AbandonedCartLog.findOne({
        where: {
          cartId: cart.id,
          reminderStage: stage,
          sentAt: { [Op.gte]: sevenDaysAgo },
        },
      });
      if (alreadySent) continue;

      const recentOrder = await db.Order.findOne({
        where: {
          userId: user.id,
          createdAt: { [Op.gte]: new Date(oldestItemTime) },
        },
      });
      if (recentOrder) continue;

      const firstItemName = items[0]?.product?.name || "sản phẩm công nghệ";
      const title =
        stage === 1
          ? "Bạn quên hoàn tất giỏ hàng tại TIENTECH!"
          : "Sản phẩm trong giỏ hàng của bạn đang có ưu đãi!";
      const message = `Giỏ hàng của bạn vẫn còn ${items.length} sản phẩm (gồm ${firstItemName}). Hoàn tất đặt hàng ngay để không bỏ lỡ ưu đãi!`;

      try {
        await db.AbandonedCartLog.create({
          cartId: cart.id,
          userId: user.id,
          reminderStage: stage,
          sentAt: new Date(),
        });

        await NotificationService.createNotification(
          {
            userId: user.id,
            title,
            message,
            type: "promotion",
            link: "/cart",
          },
          null,
          io
        ).catch(() => {});

        if (user.receiveEmail && user.email) {
          const { sendEmail, escapeHtml } = require("../common/EmailService");
          const safeEscape =
            typeof escapeHtml === "function"
              ? escapeHtml
              : (v) =>
                  String(v ?? "").replace(/[&<>"']/g, (c) => ({
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;",
                  }[c]));
          const html = `<p>Xin chào <strong>${safeEscape(user.username || "Quý khách")}</strong>,</p><p>${safeEscape(message)}</p>`;
          sendEmailAsync(sendEmail, user.email, `[TIENTECH] ${title}`, html).catch((emailErr) => {
            logger.warn({ err: emailErr?.message, cartId: cart.id }, "AbandonedCart auto email failed");
          });
        }
        sentCount++;
      } catch (err) {
        logger.warn({ err: err?.message, cartId: cart.id }, "AbandonedCart reminder error");
      }
    }

    return { sentCount, scanned: carts.length };
  }

  async sendReminderForCart(cartId, io = null, options = {}) {
    const cart = await db.Cart.findByPk(cartId, {
      include: [
        {
          model: db.CartItem,
          as: "cartItems",
          include: [{ model: db.Product, as: "product", attributes: ["id", "name", "slug"] }],
        },
        {
          model: db.User,
          as: "user",
          attributes: ["id", "email", "username", "receiveEmail", "isActive"],
        },
      ],
    });
    if (!cart || !cart.user || cart.user.isActive === false) {
      return { errCode: 1, statusCode: 404, errMessage: "CART_NOT_FOUND" };
    }
    const items = cart.cartItems || [];
    if (items.length === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "CART_EMPTY" };
    }

    // Cooldown 24h anti-spam guard
    const cooldownCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentReminder = await db.AbandonedCartLog.findOne({
      where: {
        cartId: cart.id,
        sentAt: { [Op.gte]: cooldownCutoff },
      },
      order: [["sentAt", "DESC"]],
    });
    if (recentReminder?.sentAt && new Date(recentReminder.sentAt) >= cooldownCutoff) {
      return { errCode: 429, statusCode: 429, errMessage: "REMINDER_COOLDOWN_ACTIVE" };
    }

    // Block reminding carts whose user already placed an order after oldest cart update
    const itemTimestamps = items
      .map((i) => (i.updatedAt ? new Date(i.updatedAt).getTime() : NaN))
      .filter((ts) => Number.isFinite(ts));
    if (itemTimestamps.length > 0 && db.Order && typeof db.Order.findOne === "function") {
      const oldestItemTime = Math.min(...itemTimestamps);
      const convertedOrder = await db.Order.findOne({
        where: {
          userId: cart.user.id,
          createdAt: { [Op.gte]: new Date(oldestItemTime) },
          status: { [Op.ne]: "cancelled" },
        },
      });
      if (convertedOrder) {
        return { errCode: 409, statusCode: 409, errMessage: "CART_ALREADY_CONVERTED" };
      }
    }

    let issuedVoucherCode = null;
    if (options?.voucherConfig && db.Voucher?.create) {
      const cfg = options.voucherConfig;
      const normalizedType = cfg.type === "percent" ? "percentage" : cfg.type || "percentage";
      const rawValue = Number(cfg.value || 5);
      const safeValue = normalizedType === "percentage" ? Math.min(100, Math.max(1, rawValue)) : Math.max(1, rawValue);
      const validDays = Math.max(1, Number(cfg.validDays) || 3);
      const now = new Date();
      const endDate = new Date(now.getTime() + validDays * 24 * 60 * 60 * 1000);
      const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
      issuedVoucherCode = `REC-${cart.id}-${suffix}`;

      await db.Voucher.create({
        code: issuedVoucherCode,
        name: `Ưu đãi hoàn tất giỏ hàng #${cart.id}`,
        description: `Voucher thu hồi giỏ hàng cá nhân dành riêng cho ${cart.user.username || cart.user.email}`,
        type: normalizedType,
        value: safeValue,
        minOrderValue: Number(cfg.minOrderValue || 0),
        maxDiscount: normalizedType === "percentage" && cfg.maxDiscount ? Number(cfg.maxDiscount) : null,
        maxUsage: 1,
        perUserUsage: 1,
        usedCount: 0,
        startDate: now,
        endDate,
        isActive: true,
        isPublic: false,
        targetUserIds: [Number(cart.user.id)],
      });
    }

    const firstItemName = items[0]?.product?.name || "sản phẩm công nghệ";
    const title = issuedVoucherCode
      ? `Tặng riêng bạn mã ${issuedVoucherCode} để hoàn tất giỏ hàng!`
      : "Bạn quên hoàn tất giỏ hàng tại TIENTECH!";
    const customMsg = typeof options?.customMessage === "string" ? options.customMessage.trim() : "";
    const baseMsg =
      customMsg ||
      `Giỏ hàng của bạn vẫn còn ${items.length} sản phẩm (gồm ${firstItemName}). Hoàn tất đặt hàng ngay để không bỏ lỡ ưu đãi!`;
    const message = issuedVoucherCode
      ? `${baseMsg} Sử dụng mã riêng ${issuedVoucherCode} tại bước Thanh toán.`
      : baseMsg;

    const lastLog = await db.AbandonedCartLog.findOne({
      where: { cartId: cart.id },
      order: [["reminderStage", "DESC"]],
    });
    const nextStage = (lastLog?.reminderStage || 0) + 1;

    await db.AbandonedCartLog.create({
      cartId: cart.id,
      userId: cart.user.id,
      reminderStage: nextStage,
      sentAt: new Date(),
    });

    await NotificationService.createNotification(
      {
        userId: cart.user.id,
        title,
        message,
        type: "promotion",
        link: "/cart",
        metadata: issuedVoucherCode ? { voucherCode: issuedVoucherCode, cartId: cart.id } : { cartId: cart.id },
      },
      null,
      io,
    ).catch(() => {});

    if (cart.user.receiveEmail && cart.user.email) {
      const { sendEmail, escapeHtml } = require("../common/EmailService");
      const safeEscape =
        typeof escapeHtml === "function"
          ? escapeHtml
          : (v) =>
              String(v ?? "").replace(/[&<>"']/g, (c) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
              }[c]));
      const voucherHtml = issuedVoucherCode
        ? `<p style="margin:12px 0;padding:12px;border:1px dashed #2563eb;border-radius:8px;">Mã ưu đãi riêng của bạn: <strong style="font-size:16px;color:#2563eb;">${safeEscape(issuedVoucherCode)}</strong></p>`
        : "";
      const html = `<p>Xin chào <strong>${safeEscape(cart.user.username || "Quý khách")}</strong>,</p><p>${safeEscape(baseMsg)}</p>${voucherHtml}`;
      sendEmailAsync(sendEmail, cart.user.email, `[TIENTECH] ${title}`, html).catch((emailErr) => {
        logger.warn({ err: emailErr?.message, cartId: cart.id }, "AbandonedCart manual email failed");
      });
    }

    return {
      errCode: 0,
      data: {
        cartId: cart.id,
        userId: cart.user.id,
        reminderStage: nextStage,
        voucherCode: issuedVoucherCode,
      },
    };
  }
}

module.exports = new AbandonedCartRecoveryService();
