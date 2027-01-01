const logger = require("../../utils/logger");
const db = require("../../models");
const { hasPermission, PERMISSIONS } = require("../../config/rbac");

const getAllOrderItems = async () => {
  try {
    const orderItems = await db.OrderItem.findAll({
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: [
            "id",
            "status",
            "confirmationHistory",
            "shippingAddress",
            "orderDate",
          ],
        },
        {
          model: db.Product,
          as: "product",
          attributes: ["id", "name", "basePrice"],
          include: [
            {
              model: db.ProductImage,
              as: "images",
              attributes: ["imageUrl", "isPrimary"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    const data = orderItems.map((item) => {
      const it = item.toJSON();
      if (it.product) {
        const primaryImage = it.product.images?.find(img => img.isPrimary) || it.product.images?.[0];
        it.product.image = primaryImage ? primaryImage.imageUrl : null;
        it.product.price = it.product.basePrice;
      }
      return it;
    });

    return { errCode: 0, errMessage: "OK", data };
  } catch (e) {
    logger.error("Error getAllOrderItems:", e);
    throw e;
  }
};

const getOrderItemById = async (id) => {
  try {
    const item = await db.OrderItem.findByPk(id, {
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: [
            "id",
            "status",
            "confirmationHistory",
            "shippingAddress",
            "orderDate",
          ],
        },
        {
          model: db.Product,
          as: "product",
          attributes: ["id", "name", "basePrice"],
          include: [
            {
              model: db.ProductImage,
              as: "images",
              attributes: ["imageUrl", "isPrimary"],
            },
          ],
        },
      ],
    });

    if (!item) {
      return { errCode: 1, errMessage: "OrderItem not found" };
    }

    const it = item.toJSON();
    if (it.product) {
      const primaryImage = it.product.images?.find(img => img.isPrimary) || it.product.images?.[0];
      it.product.image = primaryImage ? primaryImage.imageUrl : null;
      it.product.price = it.product.basePrice;
    }

    return { errCode: 0, errMessage: "OK", data: it };
  } catch (e) {
    logger.error("Error getOrderItemById:", e);
    throw e;
  }
};

const createOrderItem = async () => ({
  errCode: 403,
  statusCode: 403,
  code: "FINANCIAL_RECORD_IMMUTABLE",
  errMessage: "FINANCIAL_RECORD_IMMUTABLE",
});

const updateOrderItem = async () => ({
  errCode: 403,
  statusCode: 403,
  code: "FINANCIAL_RECORD_IMMUTABLE",
  errMessage: "FINANCIAL_RECORD_IMMUTABLE",
});

const deleteOrderItem = async () => ({
  errCode: 403,
  statusCode: 403,
  code: "FINANCIAL_RECORD_IMMUTABLE",
  errMessage: "FINANCIAL_RECORD_IMMUTABLE",
});

const requestReturn = async (id, reason, user = null) => {
  try {
    const item = await db.OrderItem.findByPk(id, {
      include: [{ model: db.Order, as: "order" }],
    });
    if (!item) {
      return { errCode: 1, errMessage: "OrderItem not found" };
    }

    if (
      user &&
      !hasPermission(user.role, PERMISSIONS.ORDERS_UPDATE) &&
      String(item.order.userId) !== String(user.id)
    ) {
      return { errCode: 403, errMessage: "Bạn chỉ có thể yêu cầu trả hàng cho đơn hàng của chính mình.", status: 403 };
    }

    if (item.order.status !== "delivered" && item.order.status !== "completed") {
      return { errCode: 3, errMessage: "Chỉ có thể trả hàng cho đơn hàng đã giao thành công." };
    }

    const RETURN_WINDOW_DAYS = 7;
    const deliveredRef =
      item.order.deliveredAt || item.order.updatedAt || item.order.orderDate;
    if (deliveredRef) {
      const diffMs = Date.now() - new Date(deliveredRef).getTime();
      if (diffMs > RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000) {
        return {
          errCode: 400,
          statusCode: 400,
          errorCode: "ORDER_RETURN_WINDOW_EXPIRED",
          details: [{ field: "orderId", issue: "ORDER_RETURN_WINDOW_EXPIRED", maxDays: RETURN_WINDOW_DAYS }],
        };
      }
    }

    if (item.returnStatus !== "none") {
      return { errCode: 2, errMessage: "Sản phẩm này đã được yêu cầu trả hàng trước đó." };
    }

    item.returnStatus = "requested";
    item.returnReason = reason || "Khách hàng yêu cầu trả hàng";
    item.returnRequestedAt = new Date();
    await item.save();

    try {
      const NotificationService = require("../notification/NotificationService");
      const prodName = item.productName || item.product?.name || `Sản phẩm #${item.productId}`;
      
      // 1. Thông báo cho Admin biết có yêu cầu hoàn trả mới
      await NotificationService.createNotification({
        userId: null,
        title: "Yêu cầu trả hàng mới!",
        message: `Khách hàng yêu cầu trả "${prodName}" thuộc đơn hàng #${item.order.orderCode}. Lý do: ${item.returnReason}`,
        type: "order",
        link: "/admin/orders?tab=return_requested",
      });

      // 2. Thông báo cho Khách hàng để theo dõi tiến độ
      if (item.order.userId) {
        await NotificationService.createNotification({
          userId: item.order.userId,
          title: "Yêu cầu trả hàng đã được ghi nhận",
          message: `Yêu cầu trả "${prodName}" (Đơn #${item.order.orderCode}) đã được gửi đến ban quản trị để xem xét.`,
          type: "order",
          link: `/orders-detail/${item.order.id}`,
        });
      }
    } catch (notifErr) {
      logger.warn("[OrderItemService] Error dispatching return notification:", notifErr?.message);
    }

    return { errCode: 0, errMessage: "Gửi yêu cầu trả hàng thành công", data: item };
  } catch (e) {
    logger.error("Error requestReturn:", e);
    return { errCode: -1, errMessage: e.message || "Internal server error" };
  }
};

const cancelReturnRequest = async (id, user = null) => {
  try {
    const item = await db.OrderItem.findByPk(id, {
      include: [{ model: db.Order, as: "order" }],
    });
    if (!item) {
      return { errCode: 1, errMessage: "OrderItem not found" };
    }

    if (
      user &&
      !hasPermission(user.role, PERMISSIONS.ORDERS_UPDATE) &&
      String(item.order.userId) !== String(user.id)
    ) {
      return { errCode: 403, errMessage: "Forbidden", status: 403 };
    }

    if (item.returnStatus !== "requested") {
      return { errCode: 2, errMessage: "Chỉ có thể thu hồi yêu cầu khi đang ở trạng thái 'requested'." };
    }

    const requestedAt = new Date(item.returnRequestedAt);
    const now = new Date();
    const diffHours = (now - requestedAt) / (1000 * 60 * 60);

    if (diffHours > 12) {
      return { errCode: 3, errMessage: "Đã quá thời hạn 12 giờ để thu hồi yêu cầu trả hàng." };
    }

    item.returnStatus = "none";
    item.returnReason = null;
    item.returnRequestedAt = null;
    await item.save();

    return { errCode: 0, errMessage: "Thu hồi yêu cầu trả hàng thành công", data: item };
  } catch (e) {
    logger.error("Error cancelReturnRequest:", e);
    return { errCode: -1, errMessage: e.message || "Internal server error" };
  }
};

const processReturn = async (id, statusOrAction, noteOrAdmin = null, maybeAdmin = null) => {
  const adminUser =
    typeof noteOrAdmin === "object" && noteOrAdmin !== null
      ? noteOrAdmin
      : maybeAdmin;
  const adminNote = typeof noteOrAdmin === "string" ? noteOrAdmin : "";
  const t = await db.sequelize.transaction();
  try {
    const item = await db.OrderItem.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!item) {
      await t.rollback();
      return { errCode: 1, errMessage: "OrderItem not found" };
    }

    const order = await db.Order.findByPk(item.orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!order) {
      await t.rollback();
      return { errCode: 1, errMessage: "Order not found" };
    }

    item.order = order;

    // REQUIREMENT: Admin chỉ approve/reject item đang ở trạng thái requested
    if (item.returnStatus !== "requested") {
      await t.rollback();
      return { errCode: 2, errMessage: "Chỉ có thể duyệt hoặc từ chối sản phẩm đang ở trạng thái 'requested'." };
    }

    const isApprove = ["approved", "approve", "completed"].includes(statusOrAction);
    const isReject = ["rejected", "reject"].includes(statusOrAction);

    if (!isApprove && !isReject) {
      await t.rollback();
      return { errCode: 2, errMessage: "Hành động hoặc trạng thái không hợp lệ" };
    }

    const targetStatus = isApprove ? "approved" : "rejected";
    item.returnStatus = targetStatus;
    item.returnProcessedAt = new Date();
    await item.save({ transaction: t });

    const NotificationService = require("../notification/NotificationService");

    if (isApprove) {
      // 1. Restock kho đúng một lần (với row lock) + ghi InventoryLog
      const product = await db.Product.findByPk(item.productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const productBefore = product ? product.totalStock || 0 : 0;
      const productAfter = productBefore + item.quantity;
      if (product) {
        product.totalStock = productAfter;
        product.sold = Math.max(0, (product.sold || 0) - item.quantity);
        const wasFlashSaleOrder =
          item.isFlashSale !== undefined && item.isFlashSale !== null
            ? Boolean(item.isFlashSale)
            : Number(product.flashSaleSold || 0) > 0 && Boolean(product.isFlashSale);
        if (wasFlashSaleOrder && Number(product.flashSaleSold || 0) > 0) {
          product.flashSaleSold = Math.max(
            0,
            Number(product.flashSaleSold || 0) - item.quantity,
          );
        }
        await product.save({ transaction: t });
      }

      if (item.variantId) {
        const variant = await db.ProductVariant.findByPk(item.variantId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (variant) {
          const variantBefore = variant.stock || 0;
          const variantAfter = variantBefore + item.quantity;
          variant.stock = variantAfter;
          await variant.save({ transaction: t });

          if (db.InventoryLog?.create) {
            await db.InventoryLog.create(
              {
                productId: item.productId,
                variantId: variant.id,
                orderId: order.id,
                changeAmount: item.quantity,
                stockBefore: variantBefore,
                stockAfter: variantAfter,
                reason: "order_returned",
              },
              { transaction: t },
            );
          }
        }
      } else if (product && db.InventoryLog?.create) {
        await db.InventoryLog.create(
          {
            productId: item.productId,
            variantId: null,
            orderId: order.id,
            changeAmount: item.quantity,
            stockBefore: productBefore,
            stockAfter: productAfter,
            reason: "order_returned",
          },
          { transaction: t },
        );
      }

      const allItems = await db.OrderItem.findAll({
        where: { orderId: order.id },
        transaction: t,
      });
      const orderItemsGross = allItems.reduce((sum, i) => sum + Number(i.subtotal || 0), 0);
      const effectivePaidTotal = Math.max(0, Number(order.totalPrice || 0));
      const rawItemSubtotal = Number(item.subtotal || 0);
      const proportionalRefund =
        orderItemsGross > 0 && effectivePaidTotal < orderItemsGross
          ? Math.round((rawItemSubtotal / orderItemsGross) * effectivePaidTotal)
          : rawItemSubtotal;
      const refundAmount = Math.min(effectivePaidTotal, proportionalRefund);

      const history = Array.isArray(order.confirmationHistory)
        ? [...order.confirmationHistory]
        : [];
      const loyaltyWasAwarded = history.some(
        (entry) => entry && entry.action === "loyalty_points_awarded",
      );

      // 2. Chỉ thu hồi điểm thưởng nếu đơn đã từng cộng điểm (tính theo tỷ lệ thực trả)
      if (loyaltyWasAwarded && order.userId) {
        const userToUpdate = await db.User.findByPk(order.userId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (userToUpdate) {
          const { calculateRankFromPoints } = require("../../utils/loyaltyHelper");
          const pointsToDeduct = Math.floor(Number(refundAmount) / 10000);
          if (pointsToDeduct > 0) {
            const prevPoints = Number(userToUpdate.points || 0);
            const actualDeduct = Math.min(prevPoints, pointsToDeduct);
            const newPoints = Math.max(0, prevPoints - actualDeduct);
            const newRank = calculateRankFromPoints(newPoints);

            await userToUpdate.update({ points: newPoints, rank: newRank }, { transaction: t });
            if (actualDeduct > 0 && db.LoyaltyTransaction?.create) {
              await db.LoyaltyTransaction.create(
                {
                  userId: order.userId,
                  orderId: order.id,
                  type: "adjust",
                  points: -actualDeduct,
                  balanceAfter: newPoints,
                  description: `Thu hoi diem do tra san pham ${item.productName} (#${order.orderCode})`,
                },
                { transaction: t },
              );
            }
          }
        }
      }

      // 3. Hoàn tiền nếu đơn hàng đã thanh toán (tính theo tỷ lệ voucher nếu có)
      let payment = null;
      let refundAutoSucceeded = false;
      if (order.paymentStatus === "paid") {
        payment = await db.Payment.findOne({
          where: { orderId: order.id },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (payment) {
          const method = (payment.method || order.paymentMethod || "").toLowerCase();
          const isOnlineMethod = ["momo", "paypal", "vnpay", "bank"].includes(method);

          if (isOnlineMethod) {
            const PaymentService = require("./PaymentService");
            const refundResult = await PaymentService.executeRefund(order, payment, method, refundAmount);
            if (refundResult && refundResult.success) {
              refundAutoSucceeded = true;
            }
          } else {
            refundAutoSucceeded = true;
          }

          const refundNote = `[Refund] Hoàn tiền ${refundAutoSucceeded ? "tự động" : "chờ xử lý thủ công"} ${Number(refundAmount).toLocaleString()}đ cho sản phẩm ${item.productName} (ID: ${item.id})`;
          payment.note = payment.note ? `${payment.note}\n${refundNote}` : refundNote;
          await payment.save({ transaction: t });
        }
      }

      // 4. Kiểm tra xem tất cả items trong đơn đã được duyệt trả chưa
      const allReturned = allItems.every((i) =>
        i.id === item.id ? true : (i.returnStatus === "approved" || i.returnStatus === "completed")
      );

      if (allReturned) {
        // Hoàn lượt voucher & điểm đã dùng khi toàn bộ đơn bị trả lại
        if (order.voucherCode) {
          const voucher = await db.Voucher.findOne({
            where: { code: order.voucherCode },
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (voucher) {
            voucher.usedCount = Math.max(0, (voucher.usedCount || 0) - 1);
            await voucher.save({ transaction: t });
          }
          if (db.VoucherUsage?.update) {
            await db.VoucherUsage.update(
              { status: "cancelled" },
              { where: { orderId: order.id }, transaction: t },
            );
          }
        }

        const alreadyRefundedPoints = history.some(
          (entry) => entry && entry.action === "loyalty_points_refunded",
        );
        if (order.userId && Number(order.pointsUsed || 0) > 0 && !alreadyRefundedPoints) {
          const userToRefund = await db.User.findByPk(order.userId, {
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          if (userToRefund) {
            const { calculateRankFromPoints, getHigherRank } = require("../../utils/loyaltyHelper");
            const refundedPts = Number(order.pointsUsed || 0);
            const nextPts = Number(userToRefund.points || 0) + refundedPts;
            const nextRank = getHigherRank(userToRefund.rank, calculateRankFromPoints(nextPts));
            await userToRefund.update({ points: nextPts, rank: nextRank }, { transaction: t });
            if (db.LoyaltyTransaction?.create) {
              await db.LoyaltyTransaction.create(
                {
                  userId: order.userId,
                  orderId: order.id,
                  type: "adjust",
                  points: refundedPts,
                  balanceAfter: nextPts,
                  description: `Hoan diem do tra toan bo don hang #${order.orderCode}`,
                },
                { transaction: t },
              );
            }
            history.push({
              action: "loyalty_points_refunded",
              pointsRefunded: refundedPts,
              date: new Date().toISOString(),
              actor: "system",
            });
          }
        }

        order.status = "cancelled";
        order.cancelReason = "Tất cả sản phẩm đã được trả lại.";
        if (order.paymentStatus === "paid") {
          const nextPayStatus = refundAutoSucceeded ? "refunded" : "refund_pending";
          order.paymentStatus = nextPayStatus;
          if (payment) {
            payment.status = nextPayStatus;
            await payment.save({ transaction: t });
          }
        }
        history.push({
          status: "cancelled",
          date: new Date().toISOString(),
          actor: adminUser?.username || "Admin",
          action: adminNote || "Tất cả sản phẩm đã được trả lại.",
        });
        order.confirmationHistory = history;
        await order.save({ transaction: t });
      } else if (order.paymentStatus === "paid" && payment && !refundAutoSucceeded) {
        payment.status = "refund_pending";
        order.paymentStatus = "refund_pending";
        await payment.save({ transaction: t });
        await order.save({ transaction: t });
      }

    }

    await t.commit();

    // Non-blocking post-commit notification
    NotificationService.createNotification(
      {
        userId: order.userId,
        title: isApprove
          ? "Yêu cầu trả hàng đã được chấp nhận"
          : "Yêu cầu trả hàng bị từ chối",
        message: isApprove
          ? `Yêu cầu trả hàng cho sản phẩm ${item.productName} của đơn hàng #${order.orderCode} đã được duyệt thành công.`
          : `Yêu cầu trả hàng cho sản phẩm ${item.productName} của đơn hàng #${order.orderCode} đã bị từ chối.`,
        type: "order",
      },
      null,
      null,
    ).catch(() => {});

    return {
      errCode: 0,
      errMessage: isApprove ? "Duyệt yêu cầu trả hàng thành công" : "Từ chối yêu cầu trả hàng thành công",
      data: item,
    };
  } catch (e) {
    if (t) await t.rollback();
    logger.error("Error processReturn:", e);
    return { errCode: -1, errMessage: e.message || "Internal server error" };
  }
};

module.exports = {
  getAllOrderItems,
  getOrderItemById,
  createOrderItem,
  updateOrderItem,
  deleteOrderItem,
  requestReturn,
  cancelReturnRequest,
  processReturn,
};
