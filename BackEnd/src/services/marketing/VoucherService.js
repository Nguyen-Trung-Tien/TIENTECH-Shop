const logger = require("../../utils/logger");
const db = require("../../models");
const { Op } = require("sequelize");

const normalizeTargetUserIds = (raw) => {
  if (!Array.isArray(raw)) return null;
  const ids = [
    ...new Set(
      raw
        .map((val) => Number(val))
        .filter((num) => Number.isInteger(num) && num > 0),
    ),
  ];
  return ids.length > 0 ? ids : null;
};

const isUserEligibleForVoucher = (voucher, userId = null) => {
  if (!voucher) return false;
  const targetIds = Array.isArray(voucher.targetUserIds)
    ? voucher.targetUserIds
        .map((val) => Number(val))
        .filter((num) => Number.isInteger(num) && num > 0)
    : [];
  if (targetIds.length > 0) {
    return Boolean(userId && targetIds.includes(Number(userId)));
  }
  if (voucher.isPublic === false) {
    return false;
  }
  return true;
};

const createVoucher = async (data) => {
  try {
    const existing = await db.Voucher.findOne({ where: { code: data.code } });
    if (existing) {
      return { errCode: 1, errMessage: "Mã giảm giá đã tồn tại.", data: null };
    }

    const voucherData = { ...data };
    if (voucherData.minOrderValue === "") voucherData.minOrderValue = 0;
    if (voucherData.maxDiscount === "") voucherData.maxDiscount = null;
    if (voucherData.maxUsage === "") voucherData.maxUsage = 100;
    if (voucherData.perUserUsage === "") voucherData.perUserUsage = 1;

    voucherData.isPublic =
      voucherData.isPublic !== undefined ? Boolean(voucherData.isPublic) : true;
    voucherData.targetUserIds = normalizeTargetUserIds(voucherData.targetUserIds);
    const voucher = await db.Voucher.create(voucherData);
    return {
      errCode: 0,
      errMessage: "Tạo mã giảm giá thành công.",
      data: voucher,
    };
  } catch (error) {
    logger.error("Error creating voucher:", error);
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const validateVoucher = async (code, orderTotal, userId = null) => {
  try {
    const voucher = await db.Voucher.findOne({
      where: {
        code,
        isActive: true,
        endDate: { [Op.gt]: new Date() },
        startDate: { [Op.lte]: new Date() },
      },
    });

    if (!voucher) {
      const notYetActive = await db.Voucher.findOne({
        where: { code, startDate: { [Op.gt]: new Date() } },
      });
      if (notYetActive) {
        return {
          errCode: 1,
          code: "VOUCHER_NOT_STARTED",
          statusCode: 422,
          details: [{ startDate: notYetActive.startDate }],
          errMessage: "VOUCHER_NOT_STARTED",
          data: null,
        };
      }
      return {
        errCode: 1,
        code: "VOUCHER_INVALID_OR_EXPIRED",
        statusCode: 422,
        details: [],
        errMessage: "VOUCHER_INVALID_OR_EXPIRED",
        data: null,
      };
    }

    if (voucher.usedCount >= voucher.maxUsage) {
      return {
        errCode: 2,
        code: "VOUCHER_USAGE_EXCEEDED",
        statusCode: 409,
        details: [],
        errMessage: "VOUCHER_USAGE_EXCEEDED",
        data: null,
      };
    }

    if (voucher.usedCount >= voucher.maxUsage) {
      return {
        errCode: 2,
        code: "VOUCHER_USAGE_EXCEEDED",
        statusCode: 409,
        details: [],
        errMessage: "VOUCHER_USAGE_EXCEEDED",
        data: null,
      };
    }

    if (!isUserEligibleForVoucher(voucher, userId)) {
      return {
        errCode: 5,
        code: "VOUCHER_NOT_FOR_USER",
        statusCode: 403,
        details: [],
        errMessage: "VOUCHER_NOT_FOR_USER",
        data: null,
      };
    }

    if (userId) {
      const userUsageCount = await db.VoucherUsage.count({
        where: {
          voucherId: voucher.id,
          userId: userId,
          status: { [Op.ne]: "cancelled" },
        },
      });

      if (userUsageCount >= (voucher.perUserUsage || 1)) {
        return {
          errCode: 4,
          code: "VOUCHER_ALREADY_USED",
          statusCode: 409,
          details: [],
          errMessage: "VOUCHER_ALREADY_USED",
          data: null,
        };
      }
    }

    if (orderTotal < voucher.minOrderValue) {
      return {
        errCode: 3,
        code: "VOUCHER_MIN_ORDER_NOT_MET",
        statusCode: 422,
        details: [{ minOrderValue: Number(voucher.minOrderValue) }],
        errMessage: "VOUCHER_MIN_ORDER_NOT_MET",
        data: null,
      };
    }

    let discount = 0;
    const voucherValue = Number(voucher.value);
    if (voucher.type === "percentage") {
      discount = (orderTotal * voucherValue) / 100;
      if (voucher.maxDiscount && discount > Number(voucher.maxDiscount)) {
        discount = Number(voucher.maxDiscount);
      }
    } else {
      discount = Math.min(orderTotal, voucherValue);
    }

    return {
      errCode: 0,
      errMessage: "Mã giảm giá hợp lệ.",
      data: {
        id: voucher.id,
        code: voucher.code,
        type: voucher.type,
        value: voucherValue,
        discountAmount: Number(Number(discount).toFixed(2)),
      },
    };
  } catch (error) {
    logger.error("Error validating voucher:", error);
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const checkVoucher = async (code, orderTotal, userId = null) => {
  return await validateVoucher(code, orderTotal, userId);
};

const applyVoucher = async ({ code, orderTotal, userId, orderId = null }) => {
  const t = await db.sequelize.transaction();
  try {
    const validation = await validateVoucher(code, orderTotal, userId);
    if (validation.errCode !== 0) {
      await t.rollback();
      return validation;
    }

    const voucher = await db.Voucher.findByPk(validation.data.id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (
      !voucher ||
      !voucher.isActive ||
      (voucher.maxUsage != null && voucher.usedCount >= voucher.maxUsage)
    ) {
      await t.rollback();
      return {
        errCode: 1,
        errMessage: "Voucher đã hết lượt sử dụng hoặc không còn hiệu lực.",
        data: null,
      };
    }
    if (voucher.perUserUsage != null) {
      const userUsedCount = await db.VoucherUsage.count({
        where: {
          voucherId: voucher.id,
          userId,
          status: { [Op.ne]: "cancelled" },
        },
        transaction: t,
      });
      if (userUsedCount >= voucher.perUserUsage) {
        await t.rollback();
        return {
          errCode: 1,
          errMessage: "Bạn đã sử dụng hết lượt cho phép của voucher này.",
          data: null,
        };
      }
    }

    const usage = await db.VoucherUsage.create(
      {
        voucherId: voucher.id,
        userId: userId,
        orderId: orderId,
        discountAmount: validation.data.discountAmount,
        status: orderId ? "used" : "applied",
      },
      { transaction: t },
    );

    await voucher.increment("usedCount", { by: 1, transaction: t });

    await t.commit();
    return {
      errCode: 0,
      errMessage: "Áp dụng mã thành công!",
      data: {
        usageId: usage.id,
        discountAmount: validation.data.discountAmount,
        code: voucher.code,
      },
    };
  } catch (error) {
    await t.rollback();
    logger.error("Error applying voucher:", error);
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const getAllVouchers = async () => {
  try {
    const vouchers = await db.Voucher.findAll({
      order: [["createdAt", "DESC"]],
    });

    const plainVouchers = vouchers.map((v) =>
      typeof v.get === "function" ? v.get({ plain: true }) : v,
    );
    const allTargetIds = [
      ...new Set(
        plainVouchers.flatMap((v) =>
          Array.isArray(v.targetUserIds)
            ? v.targetUserIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
            : [],
        ),
      ),
    ];

    const userMap = new Map();
    if (allTargetIds.length > 0 && db.User?.findAll) {
      const users = await db.User.findAll({
        where: { id: { [Op.in]: allTargetIds } },
        attributes: ["id", "username", "email"],
        raw: true,
      });
      for (const u of users) {
        userMap.set(Number(u.id), u);
      }
    }

    const enriched = plainVouchers.map((v) => {
      const ids = Array.isArray(v.targetUserIds)
        ? v.targetUserIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
        : [];
      return {
        ...v,
        targetUserIds: ids.length > 0 ? ids : [],
        targetUsers: ids.map((id) => userMap.get(id)).filter(Boolean),
      };
    });

    return {
      errCode: 0,
      errMessage: "Lấy danh sách mã giảm giá thành công.",
      data: enriched,
    };
  } catch (_error) {
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const updateVoucher = async (id, data) => {
  try {
    const voucher = await db.Voucher.findByPk(id);
    if (!voucher)
      return {
        errCode: 1,
        errMessage: "Không tìm thấy mã giảm giá.",
        data: null,
      };

    if (data.code && data.code !== voucher.code) {
      const existing = await db.Voucher.findOne({ where: { code: data.code } });
      if (existing)
        return {
          errCode: 2,
          errMessage: "Mã giảm giá đã tồn tại.",
          data: null,
        };
    }

    // SECURITY: Whitelist updatable fields (never allow usedCount mass-assignment)
    const ALLOWED_VOUCHER_FIELDS = [
      "code",
      "name",
      "description",
      "type",
      "value",
      "minOrderValue",
      "maxDiscount",
      "startDate",
      "endDate",
      "maxUsage",
      "perUserUsage",
      "isActive",
      "isPublic",
      "targetUserIds",
    ];
    const voucherData = {};
    for (const key of ALLOWED_VOUCHER_FIELDS) {
      if (data[key] !== undefined) {
        voucherData[key] = data[key];
      }
    }

    // INTEGRITY: Lock financial parameters once the voucher has been redeemed
    if (Number(voucher.usedCount || 0) > 0) {
      const immutableAfterUse = ["code", "type", "value", "minOrderValue", "maxDiscount"];
      for (const field of immutableAfterUse) {
        if (
          voucherData[field] !== undefined &&
          String(voucherData[field]) !== String(voucher[field])
        ) {
          return {
            errCode: 409,
            statusCode: 409,
            code: "VOUCHER_ALREADY_USED",
            errMessage: "VOUCHER_ALREADY_USED",
            data: null,
          };
        }
      }
      if (
        voucherData.maxUsage !== undefined &&
        Number(voucherData.maxUsage) < Number(voucher.usedCount)
      ) {
        return {
          errCode: 400,
          statusCode: 400,
          code: "VOUCHER_MAX_USAGE_BELOW_USED",
          errMessage: "VOUCHER_MAX_USAGE_BELOW_USED",
          data: null,
        };
      }
    }

    if (voucherData.minOrderValue === "") voucherData.minOrderValue = 0;
    if (voucherData.maxDiscount === "") voucherData.maxDiscount = null;
    if (voucherData.maxUsage === "") voucherData.maxUsage = 100;
    if (voucherData.perUserUsage === "") voucherData.perUserUsage = 1;

    const effectiveType = voucherData.type || voucher.type;
    const effectiveValue =
      voucherData.value !== undefined ? Number(voucherData.value) : Number(voucher.value);
    if (effectiveType === "percentage" && effectiveValue > 100) {
      return {
        errCode: 400,
        statusCode: 400,
        code: "INVALID_VOUCHER_PERCENTAGE",
        errMessage: "INVALID_VOUCHER_PERCENTAGE",
        data: null,
      };
    }

    const effectiveStart = voucherData.startDate ? new Date(voucherData.startDate) : new Date(voucher.startDate);
    const effectiveEnd = voucherData.endDate ? new Date(voucherData.endDate) : new Date(voucher.endDate);
    if (effectiveStart >= effectiveEnd) {
      return {
        errCode: 400,
        statusCode: 400,
        code: "INVALID_VOUCHER_DATES",
        errMessage: "INVALID_VOUCHER_DATES",
        data: null,
      };
    }

    if (voucherData.isPublic !== undefined) {
      voucherData.isPublic = Boolean(voucherData.isPublic);
    }
    if (voucherData.targetUserIds !== undefined) {
      voucherData.targetUserIds = normalizeTargetUserIds(voucherData.targetUserIds);
    }
    await voucher.update(voucherData);
    return {
      errCode: 0,
      errMessage: "Cập nhật mã giảm giá thành công.",
      data: voucher,
    };
  } catch (_error) {
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const deleteVoucher = async (id) => {
  try {
    const voucher = await db.Voucher.findByPk(id);
    if (!voucher)
      return {
        errCode: 1,
        errMessage: "Không tìm thấy mã giảm giá.",
        data: null,
      };

    const usageCount = await db.VoucherUsage.count({
      where: { voucherId: id },
    });
    if (usageCount > 0) {
      voucher.isActive = false;
      await voucher.save();
      return {
        errCode: 0,
        errMessage:
          "Mã giảm giá đã được sử dụng. Đã chuyển sang trạng thái ngưng hoạt động.",
        data: null,
      };
    }

    await voucher.destroy();
    return { errCode: 0, errMessage: "Xóa thành công.", data: null };
  } catch (error) {
    logger.error("Error in VoucherService.deleteVoucher:", error);
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

const getActiveVouchers = async (userId = null) => {
  try {
    const vouchers = await db.Voucher.findAll({
      where: {
        isActive: true,
        endDate: { [Op.gt]: new Date() },
        startDate: { [Op.lte]: new Date() },
      },
      order: [["endDate", "ASC"]],
    });
    const visibleVouchers = vouchers.filter((v) =>
      isUserEligibleForVoucher(v, userId),
    );
    return {
      errCode: 0,
      errMessage: "Lấy danh sách mã giảm giá đang hoạt động thành công.",
      data: visibleVouchers,
    };
  } catch (error) {
    logger.error("Error fetching active vouchers:", error);
    return { errCode: -1, errMessage: "Lỗi server.", data: null };
  }
};

module.exports = {
  createVoucher,
  validateVoucher,
  checkVoucher,
  applyVoucher,
  getAllVouchers,
  getActiveVouchers,
  updateVoucher,
  deleteVoucher,
};
