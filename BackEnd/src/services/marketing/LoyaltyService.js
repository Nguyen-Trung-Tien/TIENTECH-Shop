const crypto = require("crypto");
const { Op } = require("sequelize");
const db = require("../../models");
const { LOYALTY_TIERS, calculateRankFromPoints } = require("../../utils/loyaltyHelper");
const NotificationService = require("../notification/NotificationService");

const RANK_THRESHOLDS = LOYALTY_TIERS.map((tier) => ({
  rank: tier.name,
  minPoints: tier.minPoints,
}));

const getLoyaltySummary = async (userId) => {
  const user = await db.User.findByPk(userId, { attributes: ["id", "points", "rank"] });
  if (!user) return { errCode: 1, statusCode: 404, errMessage: "USER_NOT_FOUND" };

  const points = Number(user.points || 0);
  const rank = user.rank || calculateRankFromPoints(points);
  const currentIdx = RANK_THRESHOLDS.findIndex(
    (r) => r.rank.toLowerCase() === String(rank).toLowerCase(),
  );
  const nextTier = RANK_THRESHOLDS[Math.min(RANK_THRESHOLDS.length - 1, Math.max(0, currentIdx + 1))];
  const isMaxTier = currentIdx >= RANK_THRESHOLDS.length - 1;
  const expiring = await getExpiringPointsPreview(userId, 30);

  return {
    errCode: 0,
    data: {
      points,
      rank,
      nextRank: isMaxTier ? null : nextTier.rank,
      pointsToNextRank: isMaxTier ? 0 : Math.max(0, nextTier.minPoints - points),
      tiers: RANK_THRESHOLDS,
      expiringPoints: expiring.expiringPoints,
      expiringCutoffDays: expiring.daysAhead,
    },
  };
};

const computeFifoExpirablePoints = async (userId, cutoffDate, transaction = null) => {
  const txOpts = transaction ? { transaction } : {};
  const [earnedBefore, redeemedOrExpiredTotal] = await Promise.all([
    db.LoyaltyTransaction.sum("points", {
      where: {
        userId,
        type: "earn",
        points: { [Op.gt]: 0 },
        createdAt: { [Op.lte]: cutoffDate },
      },
      ...txOpts,
    }),
    db.LoyaltyTransaction.sum("points", {
      where: {
        userId,
        type: { [Op.in]: ["redeem", "expire"] },
        points: { [Op.lt]: 0 },
      },
      ...txOpts,
    }),
  ]);
  const grossEarnedBefore = Math.max(0, Number(earnedBefore || 0));
  const consumed = Math.abs(Number(redeemedOrExpiredTotal || 0));
  return Math.max(0, grossEarnedBefore - consumed);
};

const getExpiringPointsPreview = async (userId, daysAhead = 30, retentionMonths = 12) => {
  const user = await db.User.findByPk(userId, { attributes: ["id", "points"] });
  if (!user || Number(user.points || 0) <= 0) {
    return { expiringPoints: 0, daysAhead };
  }
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - retentionMonths);
  cutoffDate.setDate(cutoffDate.getDate() + daysAhead);
  const rawExpirable = await computeFifoExpirablePoints(userId, cutoffDate);
  const expiringPoints = Math.min(Number(user.points || 0), rawExpirable);
  return { expiringPoints, daysAhead };
};

const expireOldPoints = async (io = null, retentionMonths = 12) => {
  const cutoffDate = new Date();
  cutoffDate.setMonth(cutoffDate.getMonth() - retentionMonths);

  const candidateUsers = await db.LoyaltyTransaction.findAll({
    attributes: [[db.sequelize.fn("DISTINCT", db.sequelize.col("userId")), "userId"]],
    where: {
      type: "earn",
      points: { [Op.gt]: 0 },
      createdAt: { [Op.lte]: cutoffDate },
    },
    raw: true,
  });

  let processedCount = 0;
  let totalPointsExpired = 0;

  for (const row of candidateUsers) {
    const userId = row.userId;
    const t = await db.sequelize.transaction();
    try {
      const user = await db.User.findByPk(userId, { transaction: t, lock: t.LOCK.UPDATE });
      if (!user || Number(user.points || 0) <= 0) {
        await t.rollback();
        continue;
      }
      const rawExpirable = await computeFifoExpirablePoints(userId, cutoffDate, t);
      const currentPoints = Number(user.points || 0);
      const expireAmount = Math.min(currentPoints, rawExpirable);
      if (expireAmount <= 0) {
        await t.rollback();
        continue;
      }

      const balanceAfter = Math.max(0, currentPoints - expireAmount);
      const nextRank = calculateRankFromPoints(balanceAfter);
      await user.update({ points: balanceAfter, rank: nextRank }, { transaction: t });
      await db.LoyaltyTransaction.create(
        {
          userId: user.id,
          type: "expire",
          points: -expireAmount,
          balanceAfter,
          description: `Điểm thưởng quá hạn (${retentionMonths} tháng)`,
        },
        { transaction: t },
      );

      await t.commit();
      processedCount += 1;
      totalPointsExpired += expireAmount;

      NotificationService.createNotification(
        {
          userId: user.id,
          title: "Điểm thưởng đã hết hạn",
          message: `${expireAmount} điểm tích lũy quá ${retentionMonths} tháng đã hết hạn. Số dư hiện tại: ${balanceAfter} điểm.`,
          type: "promotion",
          link: "/loyalty",
          metadata: { expireAmount, balanceAfter, retentionMonths },
        },
        null,
        io,
      ).catch(() => {});
    } catch {
      await t.rollback();
    }
  }

  return { errCode: 0, data: { processedCount, totalPointsExpired } };
};

const VALID_TX_TYPES = ["earn", "redeem", "adjust", "expire"];
const REWARD_VOUCHER_ATTRS = [
  "id",
  "code",
  "name",
  "type",
  "value",
  "minOrderValue",
  "maxDiscount",
  "endDate",
  "isActive",
];

const getLoyaltyHistory = async (userId, { page = 1, limit = 20, type } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const where = { userId };
  if (type && VALID_TX_TYPES.includes(String(type))) {
    where.type = String(type);
  }
  const { rows, count } = await db.LoyaltyTransaction.findAndCountAll({
    where,
    order: [["createdAt", "DESC"]],
    offset: (safePage - 1) * safeLimit,
    limit: safeLimit,
  });

  return {
    errCode: 0,
    data: {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.ceil(count / safeLimit),
      },
    },
  };
};

const getMyRedeemedVouchers = async (userId) => {
  const numericUserId = Number(userId);
  const rows = await db.Voucher.findAll({
    where: {
      code: { [Op.like]: "LOY-%" },
    },
    order: [["createdAt", "DESC"]],
  });

  const now = new Date();
  const mine = rows
    .filter((v) => {
      const targets = Array.isArray(v.targetUserIds) ? v.targetUserIds : [];
      return targets.map(Number).includes(numericUserId);
    })
    .map((v) => {
      const plain = typeof v.get === "function" ? v.get({ plain: true }) : v;
      const isUsed = Number(plain.usedCount || 0) >= Number(plain.maxUsage || 1);
      const isExpired =
        !plain.isActive || (plain.endDate ? new Date(plain.endDate) < now : false);
      const status = isUsed ? "used" : isExpired ? "expired" : "available";
      return {
        id: plain.id,
        code: plain.code,
        name: plain.name,
        description: plain.description,
        type: plain.type,
        value: Number(plain.value || 0),
        minOrderValue: Number(plain.minOrderValue || 0),
        maxDiscount: plain.maxDiscount != null ? Number(plain.maxDiscount) : null,
        startDate: plain.startDate,
        endDate: plain.endDate,
        usedCount: Number(plain.usedCount || 0),
        maxUsage: Number(plain.maxUsage || 1),
        status,
        createdAt: plain.createdAt,
      };
    });

  return { errCode: 0, data: mine };
};

const listRewards = async ({ includeInactive = false } = {}) => {
  const where = includeInactive ? {} : { isActive: true };
  const items = await db.LoyaltyReward.findAll({
    where,
    include: [{ model: db.Voucher, as: "voucher", attributes: REWARD_VOUCHER_ATTRS }],
    order: [["pointsCost", "ASC"]],
  });
  return { errCode: 0, data: items };
};

const redeemReward = async (userId, rewardId, io = null) => {
  const t = await db.sequelize.transaction();
  try {
    const user = await db.User.findByPk(userId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!user) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, errMessage: "USER_NOT_FOUND" };
    }

    const reward = await db.LoyaltyReward.findByPk(rewardId, {
      include: [{ model: db.Voucher, as: "voucher" }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!reward || !reward.isActive) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, errMessage: "REWARD_NOT_FOUND" };
    }
    if (Number(reward.stock) <= 0) {
      await t.rollback();
      return { errCode: 1, statusCode: 409, errMessage: "REWARD_OUT_OF_STOCK" };
    }
    if (Number(user.points || 0) < Number(reward.pointsCost)) {
      await t.rollback();
      return { errCode: 1, statusCode: 409, errMessage: "INSUFFICIENT_POINTS" };
    }

    if (reward.voucher) {
      const now = new Date();
      if (!reward.voucher.isActive) {
        await t.rollback();
        return { errCode: 1, statusCode: 409, errMessage: "REWARD_VOUCHER_INACTIVE" };
      }
      if (reward.voucher.endDate && new Date(reward.voucher.endDate) < now) {
        await t.rollback();
        return { errCode: 1, statusCode: 409, errMessage: "REWARD_VOUCHER_EXPIRED" };
      }
    }

    const previousPoints = Number(user.points || 0);
    const balanceAfter = previousPoints - Number(reward.pointsCost);
    await user.update({ points: balanceAfter }, { transaction: t });
    await reward.update({ stock: Number(reward.stock) - 1 }, { transaction: t });

    let issuedVoucherCode = null;
    if (reward.voucher) {
      const uniqueSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
      issuedVoucherCode = `LOY-${reward.id}-${user.id}-${uniqueSuffix}`;
      await db.Voucher.create(
        {
          code: issuedVoucherCode,
          name: reward.voucher.name || reward.title,
          description: `Voucher đổi thưởng Loyalty: ${reward.title}`,
          type: reward.voucher.type || "fixed",
          value: reward.voucher.value,
          minOrderValue: reward.voucher.minOrderValue || 0,
          maxDiscount: reward.voucher.maxDiscount || null,
          maxUsage: 1,
          perUserUsage: 1,
          usedCount: 0,
          startDate: new Date(),
          endDate: reward.voucher.endDate,
          isActive: true,
          isPublic: false,
          targetUserIds: [Number(user.id)],
        },
        { transaction: t },
      );
    }

    const tx = await db.LoyaltyTransaction.create(
      {
        userId: user.id,
        type: "redeem",
        points: -Number(reward.pointsCost),
        balanceAfter,
        description: `Đổi thưởng: ${reward.title}`,
      },
      { transaction: t },
    );

    await t.commit();
    NotificationService.createNotification(
      {
        userId: user.id,
        title: "Đổi thưởng thành công",
        message: issuedVoucherCode
          ? `Bạn đã đổi "${reward.title}" (-${Number(reward.pointsCost)} điểm). Mã voucher riêng của bạn: ${issuedVoucherCode}.`
          : `Bạn đã đổi "${reward.title}" (-${Number(reward.pointsCost)} điểm). Số dư còn ${balanceAfter} điểm.`,
        type: "promotion",
        link: "/loyalty",
        metadata: { rewardId: reward.id, voucherCode: issuedVoucherCode, balanceAfter },
      },
      null,
      io,
    ).catch(() => {});
    return {
      errCode: 0,
      data: {
        transaction: tx,
        balanceAfter,
        voucherCode: issuedVoucherCode,
        rewardTitle: reward.title,
      },
    };
  } catch (error) {
    await t.rollback();
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

const createTemplateVoucherFromConfig = async (payload, transaction) => {
  const cfg = payload.voucherConfig;
  const normalizedType = cfg.type === "percent" ? "percentage" : cfg.type || "fixed";
  const validDays = Math.max(1, Number(cfg.validDays) || 90);
  const now = new Date();
  const endDate = new Date(now.getTime() + validDays * 24 * 60 * 60 * 1000);
  const code = `TPL-LOY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  return db.Voucher.create(
    {
      code,
      name: payload.title,
      description: payload.description || `Mẫu voucher đổi thưởng Loyalty: ${payload.title}`,
      type: normalizedType,
      value: Number(cfg.value),
      minOrderValue: Number(cfg.minOrderValue || 0),
      maxDiscount:
        normalizedType === "percentage" && cfg.maxDiscount != null
          ? Number(cfg.maxDiscount)
          : null,
      maxUsage: 999999,
      perUserUsage: 999999,
      usedCount: 0,
      startDate: now,
      endDate,
      isActive: true,
      isPublic: false,
      targetUserIds: null,
    },
    { transaction },
  );
};

const createReward = async (payload) => {
  if (payload.voucherConfig && !payload.voucherId) {
    const t = await db.sequelize.transaction();
    try {
      const templateVoucher = await createTemplateVoucherFromConfig(payload, t);
      const item = await db.LoyaltyReward.create(
        {
          title: payload.title,
          description: payload.description || null,
          pointsCost: payload.pointsCost,
          voucherId: templateVoucher.id,
          stock: payload.stock ?? 0,
          isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
        },
        { transaction: t },
      );
      await t.commit();
      const hydrated =
        (await db.LoyaltyReward.findByPk(item.id, {
          include: [{ model: db.Voucher, as: "voucher", attributes: REWARD_VOUCHER_ATTRS }],
        })) || item;
      return { errCode: 0, statusCode: 201, data: hydrated };
    } catch (error) {
      await t.rollback();
      return { errCode: -1, statusCode: 500, errMessage: error.message };
    }
  }

  const item = await db.LoyaltyReward.create({
    title: payload.title,
    description: payload.description || null,
    pointsCost: payload.pointsCost,
    voucherId: payload.voucherId || null,
    stock: payload.stock ?? 0,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
  });
  const hydrated =
    (await db.LoyaltyReward.findByPk(item.id, {
      include: [{ model: db.Voucher, as: "voucher", attributes: REWARD_VOUCHER_ATTRS }],
    })) || item;
  return { errCode: 0, statusCode: 201, data: hydrated };
};

const updateReward = async (id, payload) => {
  const item = await db.LoyaltyReward.findByPk(id);
  if (!item) return { errCode: 1, statusCode: 404, errMessage: "REWARD_NOT_FOUND" };

  if (payload.voucherConfig && !payload.voucherId) {
    const t = await db.sequelize.transaction();
    try {
      const templateVoucher = await createTemplateVoucherFromConfig(
        {
          title: payload.title ?? item.title,
          description: payload.description !== undefined ? payload.description : item.description,
          voucherConfig: payload.voucherConfig,
        },
        t,
      );
      await item.update(
        {
          title: payload.title ?? item.title,
          description: payload.description !== undefined ? payload.description : item.description,
          pointsCost: payload.pointsCost ?? item.pointsCost,
          voucherId: templateVoucher.id,
          stock: payload.stock ?? item.stock,
          isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : item.isActive,
        },
        { transaction: t },
      );
      await t.commit();
      const hydrated =
        (await db.LoyaltyReward.findByPk(item.id, {
          include: [{ model: db.Voucher, as: "voucher", attributes: REWARD_VOUCHER_ATTRS }],
        })) || item;
      return { errCode: 0, data: hydrated };
    } catch (error) {
      await t.rollback();
      return { errCode: -1, statusCode: 500, errMessage: error.message };
    }
  }

  await item.update({
    title: payload.title ?? item.title,
    description: payload.description !== undefined ? payload.description : item.description,
    pointsCost: payload.pointsCost ?? item.pointsCost,
    voucherId: payload.voucherId !== undefined ? payload.voucherId : item.voucherId,
    stock: payload.stock ?? item.stock,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : item.isActive,
  });
  const hydrated =
    (await db.LoyaltyReward.findByPk(item.id, {
      include: [{ model: db.Voucher, as: "voucher", attributes: REWARD_VOUCHER_ATTRS }],
    })) || item;
  return { errCode: 0, data: hydrated };
};

const getAdminOverview = async () => {
  const [
    activeRewardsCount,
    outOfStockRewardsCount,
    lowStockRewardsCount,
    totalRedemptions,
    earnedSum,
    redeemedSum,
  ] = await Promise.all([
    db.LoyaltyReward.count({ where: { isActive: true } }),
    db.LoyaltyReward.count({ where: { stock: { [Op.lte]: 0 } } }),
    db.LoyaltyReward.count({ where: { isActive: true, stock: { [Op.gt]: 0, [Op.lte]: 5 } } }),
    db.LoyaltyTransaction.count({ where: { type: "redeem" } }),
    db.LoyaltyTransaction.sum("points", { where: { type: "earn" } }),
    db.LoyaltyTransaction.sum("points", { where: { type: "redeem" } }),
  ]);

  return {
    errCode: 0,
    data: {
      activeRewardsCount: Number(activeRewardsCount || 0),
      outOfStockRewardsCount: Number(outOfStockRewardsCount || 0),
      lowStockRewardsCount: Number(lowStockRewardsCount || 0),
      totalRedemptions: Number(totalRedemptions || 0),
      totalPointsEarned: Math.abs(Number(earnedSum || 0)),
      totalPointsRedeemed: Math.abs(Number(redeemedSum || 0)),
    },
  };
};

const getAdminTransactions = async ({ page = 1, limit = 20, type, search } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const where = {};
  if (type && VALID_TX_TYPES.includes(String(type))) {
    where.type = String(type);
  }

  const trimmedSearch = typeof search === "string" ? search.trim() : "";
  const userInclude = {
    model: db.User,
    as: "user",
    attributes: ["id", "username", "email", "rank", "points"],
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

  const { rows, count } = await db.LoyaltyTransaction.findAndCountAll({
    where,
    include: [userInclude],
    order: [["createdAt", "DESC"]],
    offset: (safePage - 1) * safeLimit,
    limit: safeLimit,
  });

  return {
    errCode: 0,
    data: {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.ceil(count / safeLimit),
      },
    },
  };
};

const deleteReward = async (id) => {
  const item = await db.LoyaltyReward.findByPk(id);
  if (!item) return { errCode: 1, statusCode: 404, errMessage: "REWARD_NOT_FOUND" };
  if (Number(item.redemptionCount || 0) > 0) {
    await item.update({ isActive: false });
    return { errCode: 0, code: "REWARD_DEACTIVATED", data: { id: item.id, isActive: false } };
  }
  await item.destroy();
  return { errCode: 0, data: { id: item.id } };
};

const adjustUserPoints = async ({ userId, points, reason }, adminId, io = null) => {
  const t = await db.sequelize.transaction();
  try {
    const user = await db.User.findByPk(userId, { transaction: t, lock: t.LOCK.UPDATE });
    if (!user) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, errMessage: "USER_NOT_FOUND" };
    }
    const previousPoints = Number(user.points || 0);
    const previousRank = user.rank || calculateRankFromPoints(previousPoints);
    const delta = Number(points);
    const balanceAfter = Math.max(0, previousPoints + delta);
    const actualDelta = balanceAfter - previousPoints;
    const nextRank = calculateRankFromPoints(balanceAfter);
    await user.update({ points: balanceAfter, rank: nextRank }, { transaction: t });

    const tx = await db.LoyaltyTransaction.create(
      {
        userId: user.id,
        type: "adjust",
        points: actualDelta,
        balanceAfter,
        description: reason || `Admin #${adminId} điều chỉnh điểm`,
      },
      { transaction: t },
    );

    if (db.AuditLog) {
      await db.AuditLog.create(
        {
          adminId,
          targetUserId: user.id,
          action: "LOYALTY_ADJUST_POINTS",
          previousState: { points: previousPoints, rank: previousRank },
          newState: { points: balanceAfter, rank: nextRank },
          status: "SUCCESS",
          reason: reason || null,
        },
        { transaction: t },
      ).catch(() => {});
    }

    await t.commit();
    const rankChanged = previousRank.toLowerCase() !== nextRank.toLowerCase();
    const signLabel = delta >= 0 ? `+${delta}` : `${delta}`;
    NotificationService.createNotification(
      {
        userId: user.id,
        title: rankChanged ? `Cập nhật hạng thành viên: ${nextRank}` : "Biến động điểm Loyalty",
        message: rankChanged
          ? `Điểm của bạn thay đổi ${signLabel} điểm (số dư: ${balanceAfter}). Hạng hiện tại: ${nextRank}.`
          : `Tài khoản của bạn vừa được điều chỉnh ${signLabel} điểm. Số dư hiện tại: ${balanceAfter} điểm.`,
        type: "promotion",
        link: "/loyalty",
        metadata: { delta, balanceAfter, previousRank, nextRank, reason: reason || null },
      },
      null,
      io,
    ).catch(() => {});
    return { errCode: 0, data: { transaction: tx, balanceAfter, rank: nextRank } };
  } catch (error) {
    await t.rollback();
    return { errCode: -1, statusCode: 500, errMessage: error.message };
  }
};

module.exports = {
  getLoyaltySummary,
  getLoyaltyHistory,
  getMyRedeemedVouchers,
  listRewards,
  redeemReward,
  createReward,
  updateReward,
  deleteReward,
  adjustUserPoints,
  getAdminOverview,
  getAdminTransactions,
  getExpiringPointsPreview,
  expireOldPoints,
};
