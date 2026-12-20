const logger = require("../../utils/logger");
const db = require("../../models");
const { hasPermission, PERMISSIONS } = require("../../config/rbac");
const NotificationService = require("../notification/NotificationService");

const getRepliesByReview = async (reviewId) => {
  try {
    const replies = await db.ReviewReply.findAll({
      where: { reviewId },
      include: [
        {
          model: db.User,
          as: "user",
          attributes: ["id", "username", "avatar", "role"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    return { errCode: 0, data: replies };
  } catch (err) {
    logger.error(err);
    return { errCode: 1, errMessage: "Lỗi khi lấy reply" };
  }
};

const createReply = async (data, io = null) => {
  try {
    const newReply = await db.ReviewReply.create({
      reviewId: data.reviewId,
      userId: data.userId,
      comment: data.comment,
    });

    const replyWithUser = await db.ReviewReply.findByPk(newReply.id, {
      include: [
        {
          model: db.User,
          as: "user",
          attributes: ["id", "username", "avatar", "role"],
        },
      ],
    });

    const review = await db.Review.findByPk(data.reviewId, {
      attributes: ["id", "userId", "productId"],
      include: [{ model: db.Product, as: "product", attributes: ["slug", "name"] }],
    }).catch(() => null);

    if (review?.userId && String(review.userId) !== String(data.userId)) {
      const replierName = replyWithUser?.user?.username || "Người dùng";
      const productSlug = review.product?.slug;
      NotificationService.createNotification(
        {
          userId: review.userId,
          title: "Phản hồi mới cho đánh giá của bạn",
          message: `${replierName} vừa trả lời bình luận của bạn${review.product?.name ? ` về ${review.product.name}` : ""}.`,
          type: "system",
          link: productSlug ? `/product-detail/${productSlug}` : "/products",
          metadata: { reviewId: data.reviewId, replyId: newReply.id },
        },
        null,
        io,
      ).catch(() => {});
    }

    return { errCode: 0, data: replyWithUser };
  } catch (err) {
    logger.error(err);
    return { errCode: 1, errMessage: "Lỗi khi tạo reply" };
  }
};

const deleteReply = async (replyId, user) => {
  try {
    const reply = await db.ReviewReply.findByPk(replyId);
    if (!reply) return { errCode: 2, errMessage: "Reply không tồn tại" };

    if (!hasPermission(user.role, PERMISSIONS.REVIEWS_MANAGE) && String(reply.userId) !== String(user.id)) {
      return { errCode: 3, errMessage: "Bạn không có quyền xóa reply này" };
    }

    await reply.destroy();
    return { errCode: 0, message: "Đã xóa reply" };
  } catch (err) {
    logger.error(err);
    return { errCode: 1, errMessage: "Lỗi khi xóa reply" };
  }
};

module.exports = {
  getRepliesByReview,
  createReply,
  deleteReply,
};
