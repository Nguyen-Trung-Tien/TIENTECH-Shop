const logger = require("../../../utils/logger");
const crypto = require("crypto");
const { Op } = require("sequelize");
const db = require("../../../models");
const VoucherService = require("../../marketing/VoucherService");
const SystemSettingService = require("../../system/SystemSettingService");
const {
  sendOrderCreatedEmail,
  sendAdminNewOrderEmail,
} = require("../../common/EmailService");
const {
  acquireLock,
  releaseLock,
  deleteCache,
  deleteCacheByPattern,
} = require("../../../config/redis");
const {
  calculateFinalPrice,
  isFlashSaleActive,
  addMoney,
  subMoney,
  mulMoney,
  toVndInt,
} = require("../../../utils/priceHelper");
const ShippingProviderService = require("../../shipping/ShippingProviderService");
const {
  POINT_VALUE_VND,
  calculateMaxUsablePoints,
} = require("../../../utils/loyaltyHelper");
const { getUserProfileKey } = require("../../user/AuthHelper");
const { hasPermission, PERMISSIONS } = require("../../../config/rbac");

const createOrder = async (data, actor = null) => {
  // SECURITY: Always enforce effectiveUserId based on caller
  const isElevated = Boolean(
    actor && hasPermission(actor.role, PERMISSIONS.ORDERS_UPDATE),
  );
  let effectiveUserId = data.userId;
  if (actor && !isElevated) {
    effectiveUserId = actor.id;
  } else if (!effectiveUserId && actor) {
    effectiveUserId = actor.id;
  }

  if (!effectiveUserId) {
    return {
      errCode: 1,
      errMessage: "Missing required fields (userId)",
    };
  }

  const lockKey = `order_create:${effectiveUserId}`;
  const lockToken = await acquireLock(lockKey, 8);
  if (!lockToken) {
    return {
      errCode: 429,
      errMessage:
        "Hệ thống đang xử lý đơn hàng của bạn, vui lòng không nhấn đặt hàng liên tục.",
    };
  }

  const t = await db.sequelize.transaction();
  try {
    const {
      shippingAddress,
      receiverName,
      receiverPhone,
      paymentMethod,
      note,
      orderItems = [],
      voucherCode,
      idempotencyKey: rawIdempotencyKey,
    } = data;

    const idempotencyKey =
      typeof rawIdempotencyKey === "string" && rawIdempotencyKey.trim()
        ? rawIdempotencyKey.trim().slice(0, 128)
        : null;

    if (!shippingAddress || !orderItems.length) {
      await t.rollback();
      return {
        errCode: 1,
        code: "VALIDATION_ERROR",
        errMessage: "Missing required fields (shippingAddress, orderItems)",
      };
    }

    if (idempotencyKey) {
      const existingOrder = await db.Order.findOne({
        where: { idempotencyKey },
        include: [{ model: db.OrderItem, as: "orderItems" }],
        transaction: t,
      });
      if (existingOrder) {
        if (Number(existingOrder.userId) !== Number(effectiveUserId)) {
          await t.rollback();
          return {
            errCode: 409,
            code: "IDEMPOTENCY_CONFLICT",
            errMessage: "Idempotency key conflict.",
          };
        }
        await t.commit();
        return {
          errCode: 0,
          errMessage: "Create order successfully",
          data: existingOrder,
          replayed: true,
        };
      }
    }

    const orderCode = `ORD${Date.now()}${crypto.randomInt(100, 999)}`;
    const formattedItems = [];
    const inventoryLogs = [];
    const flashSaleOrderQtyByProduct = new Map();
    let calculatedTotal = 0;

    // Sort deterministically to avoid InnoDB row-lock deadlocks across concurrent checkouts
    const sortedOrderItems = [...orderItems].sort((a, b) => {
      const pDiff = Number(a.productId || 0) - Number(b.productId || 0);
      if (pDiff !== 0) return pDiff;
      return Number(a.variantId || 0) - Number(b.variantId || 0);
    });

    // Batch-fetch product images once to eliminate N+1 queries inside the transaction
    const uniqueProductIds = [
      ...new Set(sortedOrderItems.map((it) => Number(it.productId)).filter(Boolean)),
    ];
    const allProductImages = uniqueProductIds.length
      ? await db.ProductImage.findAll({
          where: { productId: { [Op.in]: uniqueProductIds } },
          transaction: t,
        })
      : [];
    const imagesByProductId = new Map();
    for (const img of allProductImages) {
      const pid = Number(img.productId);
      if (!imagesByProductId.has(pid)) imagesByProductId.set(pid, []);
      imagesByProductId.get(pid).push(img);
    }

    for (const item of sortedOrderItems) {
      const product = await db.Product.findByPk(item.productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!product || !product.isActive) {
        await t.rollback();
        return {
          errCode: 3,
          code: "PRODUCT_NOT_FOUND",
          errMessage: `Sản phẩm ${item.productId} không tồn tại hoặc đã ngừng kinh doanh.`,
        };
      }

      if (product.hasVariants && !item.variantId) {
        await t.rollback();
        return {
          errCode: 4,
          code: "PRODUCT_VARIANT_REQUIRED",
          errMessage: `Vui lòng chọn phiên bản cho sản phẩm ${product.name}.`,
        };
      }

      let variant = null;
      if (item.variantId) {
        variant = await db.ProductVariant.findOne({
          where: { id: item.variantId, productId: product.id },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (!variant || !variant.isActive) {
          await t.rollback();
          return {
            errCode: 4,
            code: "PRODUCT_VARIANT_NOT_FOUND",
            errMessage: `Phiên bản sản phẩm ${item.variantId} không hợp lệ.`,
          };
        }
      }

      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity <= 0) {
        await t.rollback();
        return {
          errCode: 5,
          code: "INVALID_QUANTITY",
          errMessage: "Số lượng không hợp lệ.",
        };
      }

      if (variant) {
        const stockBefore = Number(variant.stock || 0);
        if (stockBefore < quantity) {
          await t.rollback();
          return {
            errCode: 409,
            code: "INVENTORY_OUT_OF_STOCK",
            details: [
              {
                field: "orderItems",
                issue: "EXCEEDS_AVAILABLE_STOCK",
                productId: product.id,
                variantId: variant.id,
                available: stockBefore,
              },
            ],
            errMessage: `Sản phẩm ${product.name} (phiên bản ${variant.sku}) không đủ tồn kho.`,
          };
        }

        const [variantAffected] = await db.ProductVariant.update(
          { stock: db.sequelize.literal(`stock - ${quantity}`) },
          {
            where: { id: variant.id, stock: { [Op.gte]: quantity } },
            transaction: t,
          },
        );
        if (!variantAffected) {
          await t.rollback();
          return {
            errCode: 409,
            code: "INVENTORY_OUT_OF_STOCK",
            details: [
              {
                field: "orderItems",
                issue: "EXCEEDS_AVAILABLE_STOCK",
                productId: product.id,
                variantId: variant.id,
                available: stockBefore,
              },
            ],
            errMessage: `Sản phẩm ${product.name} (phiên bản ${variant.sku}) không đủ tồn kho.`,
          };
        }

        await db.Product.update(
          {
            totalStock: db.sequelize.literal(`GREATEST(0, totalStock - ${quantity})`),
            sold: db.sequelize.literal(`sold + ${quantity}`),
          },
          { where: { id: product.id }, transaction: t },
        );

        inventoryLogs.push({
          productId: product.id,
          variantId: variant.id,
          changeAmount: -quantity,
          stockBefore,
          stockAfter: stockBefore - quantity,
          reason: "order_created",
          actorId: effectiveUserId,
          note: `Order ${orderCode}`,
        });
      } else {
        const stockBefore = Number(product.totalStock || 0);
        if (stockBefore < quantity) {
          await t.rollback();
          return {
            errCode: 409,
            code: "INVENTORY_OUT_OF_STOCK",
            details: [
              {
                field: "orderItems",
                issue: "EXCEEDS_AVAILABLE_STOCK",
                productId: product.id,
                variantId: null,
                available: stockBefore,
              },
            ],
            errMessage: `Sản phẩm ${product.name} không đủ tồn kho.`,
          };
        }

        const [productAffected] = await db.Product.update(
          {
            totalStock: db.sequelize.literal(`totalStock - ${quantity}`),
            sold: db.sequelize.literal(`sold + ${quantity}`),
          },
          {
            where: { id: product.id, totalStock: { [Op.gte]: quantity } },
            transaction: t,
          },
        );
        if (!productAffected) {
          await t.rollback();
          return {
            errCode: 409,
            code: "INVENTORY_OUT_OF_STOCK",
            details: [
              {
                field: "orderItems",
                issue: "EXCEEDS_AVAILABLE_STOCK",
                productId: product.id,
                variantId: null,
                available: stockBefore,
              },
            ],
            errMessage: `Sản phẩm ${product.name} không đủ tồn kho.`,
          };
        }

        inventoryLogs.push({
          productId: product.id,
          variantId: null,
          changeAmount: -quantity,
          stockBefore,
          stockAfter: stockBefore - quantity,
          reason: "order_created",
          actorId: effectiveUserId,
          note: `Order ${orderCode}`,
        });
      }

      // Flash Sale Quota & Per-User Limit enforcement (anti-hoarding)
      if (isFlashSaleActive(product)) {
        const fsStock = product.flashSaleStock != null ? Number(product.flashSaleStock) : null;
        const fsSold = Number(product.flashSaleSold || 0);
        const fsMaxPerUser =
          product.flashSaleMaxPerUser != null ? Number(product.flashSaleMaxPerUser) : null;

        if (fsStock !== null && fsSold + quantity > fsStock) {
          await t.rollback();
          return {
            errCode: 409,
            code: "FLASH_SALE_QUOTA_EXCEEDED",
            details: [
              {
                field: "orderItems",
                issue: "FLASH_SALE_QUOTA_EXCEEDED",
                productId: product.id,
                available: Math.max(0, fsStock - fsSold),
              },
            ],
            errMessage: "FLASH_SALE_QUOTA_EXCEEDED",
          };
        }

        if (fsMaxPerUser !== null && fsMaxPerUser > 0) {
          const priorWindowStart = product.flashSaleStart
            ? new Date(product.flashSaleStart)
            : new Date(Date.now() - 24 * 60 * 60 * 1000);
          const alreadyBought = Number(
            (await db.OrderItem.sum("quantity", {
              where: { productId: product.id },
              include: [
                {
                  model: db.Order,
                  as: "order",
                  attributes: [],
                  where: {
                    userId: effectiveUserId,
                    status: { [Op.ne]: "cancelled" },
                    createdAt: { [Op.gte]: priorWindowStart },
                  },
                },
              ],
              transaction: t,
            })) || 0,
          );
          const currentOrderAccumulated =
            (flashSaleOrderQtyByProduct.get(product.id) || 0) + quantity;

          if (alreadyBought + currentOrderAccumulated > fsMaxPerUser) {
            await t.rollback();
            return {
              errCode: 409,
              code: "FLASH_SALE_USER_LIMIT_EXCEEDED",
              details: [
                {
                  field: "orderItems",
                  issue: "FLASH_SALE_USER_LIMIT_EXCEEDED",
                  productId: product.id,
                  limit: fsMaxPerUser,
                  alreadyBought,
                },
              ],
              errMessage: "FLASH_SALE_USER_LIMIT_EXCEEDED",
            };
          }
          flashSaleOrderQtyByProduct.set(product.id, currentOrderAccumulated);
        }

        if (fsStock !== null) {
          const [fsUpdated] = await db.Product.update(
            { flashSaleSold: db.sequelize.literal(`flashSaleSold + ${quantity}`) },
            {
              where: {
                id: product.id,
                [Op.and]: db.sequelize.literal(`flashSaleSold + ${quantity} <= flashSaleStock`),
              },
              transaction: t,
            },
          );
          if (!fsUpdated) {
            await t.rollback();
            return {
              errCode: 409,
              code: "FLASH_SALE_QUOTA_EXCEEDED",
              errMessage: "FLASH_SALE_QUOTA_EXCEEDED",
            };
          }
        } else {
          await db.Product.update(
            { flashSaleSold: db.sequelize.literal(`flashSaleSold + ${quantity}`) },
            { where: { id: product.id }, transaction: t },
          );
        }
      }

      const unitPrice = calculateFinalPrice(product, variant);
      const subtotal = mulMoney(unitPrice, quantity);
      calculatedTotal = addMoney(calculatedTotal, subtotal);

      const productImages = imagesByProductId.get(Number(product.id)) || [];
      const primaryImage =
        productImages.find((img) => img.isPrimary) || productImages[0];
      const variantImage = variant
        ? productImages.find((img) => img.variantId === variant.id) ||
          primaryImage
        : primaryImage;

      formattedItems.push({
        productId: product.id,
        variantId: variant ? variant.id : null,
        productName: product.name,
        quantity,
        price: unitPrice,
        subtotal,
        isFlashSale: Boolean(isFlashSaleActive(product)),
        image: variantImage?.imageUrl || null,
      });
    }

    let discountAmount = 0;
    let appliedVoucher = null;

    if (voucherCode) {
      // SECURITY: Validate voucher strictly for the effective user and lock row to prevent race conditions
      const voucherRes = await VoucherService.checkVoucher(
        voucherCode,
        calculatedTotal,
        effectiveUserId,
      );
      if (voucherRes.errCode === 0) {
        appliedVoucher = await db.Voucher.findOne({
          where: { code: voucherCode },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (
          !appliedVoucher ||
          !appliedVoucher.isActive ||
          (appliedVoucher.maxUsage != null &&
            appliedVoucher.usedCount >= appliedVoucher.maxUsage)
        ) {
          await t.rollback();
          return {
            errCode: 1,
            errMessage: "Voucher đã hết lượt sử dụng hoặc không còn hiệu lực.",
          };
        }
        if (appliedVoucher.perUserUsage != null) {
          const userUsedCount = await db.VoucherUsage.count({
            where: {
              voucherId: appliedVoucher.id,
              userId: effectiveUserId,
              status: { [Op.ne]: "cancelled" },
            },
            transaction: t,
          });
          if (userUsedCount >= appliedVoucher.perUserUsage) {
            await t.rollback();
            return {
              errCode: 1,
              errMessage: "Bạn đã sử dụng hết lượt cho phép của voucher này.",
            };
          }
        }
        discountAmount = Math.min(
          calculatedTotal,
          toVndInt(voucherRes.data.discountAmount),
        );
        await appliedVoucher.increment("usedCount", { by: 1, transaction: t });
      } else {
        await t.rollback();
        return voucherRes;
      }
    }

    const subtotalAfterVoucher = Math.max(0, subMoney(calculatedTotal, discountAmount));
    const requestedPoints = Math.max(0, Math.floor(Number(data.pointsUsed) || 0));
    let actualPointsUsed = 0;
    let pointsDiscount = 0;
    let pointsBalanceAfter = 0;

    if (requestedPoints > 0) {
      const loyaltyUser = await db.User.findByPk(effectiveUserId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!loyaltyUser) {
        await t.rollback();
        return { errCode: 1, errMessage: "Người dùng không tồn tại." };
      }

      const availablePoints = Math.max(0, Number(loyaltyUser.points || 0));
      if (requestedPoints > availablePoints) {
        await t.rollback();
        return {
          errCode: 1,
          errMessage: `Số điểm tích lũy không đủ (hiện có ${availablePoints} điểm).`,
        };
      }

      const maxUsablePoints = calculateMaxUsablePoints(subtotalAfterVoucher);
      actualPointsUsed = Math.min(requestedPoints, maxUsablePoints);
      pointsDiscount = actualPointsUsed * POINT_VALUE_VND;
      pointsBalanceAfter = Math.max(0, availablePoints - actualPointsUsed);

      if (actualPointsUsed > 0) {
        await loyaltyUser.decrement("points", {
          by: actualPointsUsed,
          transaction: t,
        });
      }
    }

    const selectedPaymentMethod = (paymentMethod || "cod").toLowerCase();

    // Check payment method settings
    const isPaymentEnabled = await SystemSettingService.getSetting(
      `PAYMENT_${selectedPaymentMethod.toUpperCase()}_ENABLED`,
      true,
    );
    if (isPaymentEnabled === false || isPaymentEnabled === "false") {
      await t.rollback();
      return {
        errCode: 1,
        code: "PAYMENT_METHOD_DISABLED",
        errMessage: `Phương thức thanh toán ${selectedPaymentMethod.toUpperCase()} hiện đang tạm ngưng phục vụ trên hệ thống.`,
      };
    }

    const shippingQuote = await ShippingProviderService.calculateFeeAsync({
      provider: data.shippingProvider || "ghn",
      province: data.shippingProvince || shippingAddress || "",
      weightGrams: Number(data.weightGrams) || 1000,
      orderTotal: calculatedTotal,
    });
    const shippingFee = toVndInt(shippingQuote?.data?.fee ?? 0);
    const shippingProvider = shippingQuote?.data?.provider || data.shippingProvider || "ghn";
    const estimatedDeliveryAt = shippingQuote?.data?.estimatedDeliveryAt
      ? new Date(shippingQuote.data.estimatedDeliveryAt)
      : null;
    const finalTotal = Math.max(
      0,
      subMoney(addMoney(subtotalAfterVoucher, shippingFee), pointsDiscount),
    );

    // SECURITY: Never trust client-supplied paymentStatus or paypalDetails.
    // PayPal payments MUST be created unpaid/pending and verified server-side via PaypalService capture.
    if (
      selectedPaymentMethod === "paypal" &&
      (data.paymentStatus === "paid" || data.paypalDetails)
    ) {
      await t.rollback();
      return {
        errCode: 1,
        errMessage: "Thanh toán PayPal phải được xác thực trực tiếp qua máy chủ.",
      };
    }

    const order = await db.Order.create(
      {
        orderCode,
        idempotencyKey,
        userId: effectiveUserId,
        totalPrice: finalTotal,
        discountAmount,
        pointsUsed: actualPointsUsed,
        pointsDiscount,
        voucherCode: voucherCode || null,
        shippingAddress,
        receiverName: receiverName || null,
        receiverPhone: receiverPhone || null,
        paymentMethod: selectedPaymentMethod,
        shippingProvider,
        shippingFee,
        estimatedDeliveryAt,
        note: note || "",
        paymentStatus: "unpaid",
        status: "pending",
        orderItems: formattedItems,
      },
      {
        include: [{ model: db.OrderItem, as: "orderItems" }],
        transaction: t,
      },
    );

    if (actualPointsUsed > 0 && db.LoyaltyTransaction) {
      await db.LoyaltyTransaction.create(
        {
          userId: effectiveUserId,
          orderId: order.id,
          type: "redeem",
          points: -actualPointsUsed,
          balanceAfter: pointsBalanceAfter,
          description: `Redeem ${actualPointsUsed} points for order ${orderCode}`,
        },
        { transaction: t },
      );
    }

    if (inventoryLogs.length && db.InventoryLog) {
      await db.InventoryLog.bulkCreate(
        inventoryLogs.map((log) => ({ ...log, orderId: order.id })),
        { transaction: t },
      );
    }

    if (voucherCode && appliedVoucher) {
      await db.VoucherUsage.create(
        {
          voucherId: appliedVoucher.id,
          userId: effectiveUserId,
          orderId: order.id,
          discountAmount,
          status: "used",
        },
        { transaction: t },
      );
    }

    // SECURITY: Remove only purchased items from the effective user's cart
    // (skip when checkoutMode === "buy_now" so "Mua ngay" remains independent from cart)
    if (data.checkoutMode !== "buy_now") {
      const cart = await db.Cart.findOne({
        where: { userId: effectiveUserId },
        transaction: t,
      });
      if (cart) {
        const { Op } = require("sequelize");
        const itemPairs = formattedItems.map((it) => ({
          productId: it.productId,
          variantId: it.variantId || null,
        }));
        await db.CartItem.destroy({
          where: {
            cartId: cart.id,
            [Op.or]: itemPairs,
          },
          transaction: t,
        });
      }
    }

    await t.commit();

    try {
      await Promise.all([
        deleteCacheByPattern("dashboard_*"),
        deleteCacheByPattern("products_*"),
        deleteCacheByPattern("home_page_*"),
        deleteCacheByPattern("flash_sale_*"),
        ...(actualPointsUsed > 0 ? [deleteCache(getUserProfileKey(effectiveUserId))] : []),
      ]);
    } catch (cacheErr) {
      logger.warn("Failed to invalidate caches after order creation:", cacheErr?.message);
    }

    // Async Email Notifications
    setImmediate(async () => {
      try {
        const user = await db.User.findByPk(effectiveUserId, {
          attributes: ["id", "username", "email", "phone", "receiveEmail"],
        });

        const [notifyUser, notifyAdmin] = await Promise.all([
          SystemSettingService.getSetting("EMAIL_NOTIFY_USER_ORDER_CREATED", true),
          SystemSettingService.getSetting("EMAIL_NOTIFY_ADMIN_NEW_ORDER", true),
        ]);

        if (notifyUser && notifyUser !== "false" && user?.email) {
          await sendOrderCreatedEmail(user, order);
        }

        if (notifyAdmin && notifyAdmin !== "false") {
          const adminEmail =
            (await SystemSettingService.getSetting("ADMIN_NOTIFICATION_EMAIL", "")) ||
            (await SystemSettingService.getSetting("STORE_EMAIL", "")) ||
            process.env.EMAIL_USER ||
            "";
          if (adminEmail) {
            await sendAdminNewOrderEmail(adminEmail, order, user);
          }
        }
      } catch (mailErr) {
        if (!String(mailErr?.message || "").includes("connection manager was closed")) {
          logger.error("Order creation email error:", mailErr.message);
        }
      }
    });

    return { errCode: 0, errMessage: "Create order successfully", data: order };
  } catch (e) {
    await t.rollback();
    logger.error("Error in createOrder:", e);
    return {
      errCode: 500,
      statusCode: 500,
      code: "INTERNAL_SERVER_ERROR",
      errMessage: e.message || "Lỗi tạo đơn hàng.",
    };
  } finally {
    if (lockToken) {
      await releaseLock(lockKey, lockToken);
    }
  }
};

module.exports = {
  createOrder,
};
