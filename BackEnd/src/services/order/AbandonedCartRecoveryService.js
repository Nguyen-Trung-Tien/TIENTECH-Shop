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

      const alreadySent = await db.AbandonedCartLog.findOne({
        where: { cartId: cart.id, reminderStage: stage },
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
          sendEmailAsync({
            to: user.email,
            subject: `[TIENTECH] ${title}`,
            html: `<p>Xin chào <strong>${user.username || "Quý khách"}</strong>,</p><p>${message}</p>`,
          }).catch(() => {});
        }
        sentCount++;
      } catch (err) {
        logger.warn({ err: err?.message, cartId: cart.id }, "AbandonedCart reminder error");
      }
    }

    return { sentCount, scanned: carts.length };
  }

  async sendReminderForCart(cartId, io = null) {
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
          attributes: ["id", "email", "username", "receiveEmail"],
        },
      ],
    });
    if (!cart || !cart.user) {
      return { errCode: 1, statusCode: 404, errMessage: "CART_NOT_FOUND" };
    }
    const items = cart.cartItems || [];
    if (items.length === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "CART_EMPTY" };
    }

    const firstItemName = items[0]?.product?.name || "sản phẩm công nghệ";
    const title = "Bạn quên hoàn tất giỏ hàng tại TIENTECH!";
    const message = `Giỏ hàng của bạn vẫn còn ${items.length} sản phẩm (gồm ${firstItemName}). Hoàn tất đặt hàng ngay để không bỏ lỡ ưu đãi!`;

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
      },
      null,
      io,
    ).catch(() => {});

    if (cart.user.receiveEmail && cart.user.email) {
      sendEmailAsync({
        to: cart.user.email,
        subject: `[TIENTECH] ${title}`,
        html: `<p>Xin chào <strong>${cart.user.username || "Quý khách"}</strong>,</p><p>${message}</p>`,
      }).catch(() => {});
    }

    return { errCode: 0, data: { cartId: cart.id, userId: cart.user.id, reminderStage: nextStage } };
  }
}

module.exports = new AbandonedCartRecoveryService();
