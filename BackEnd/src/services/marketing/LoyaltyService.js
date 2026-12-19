const crypto = require("crypto");
const db = require("../../models");
const { calculateRankFromPoints } = require("../../utils/loyaltyHelper");
const NotificationService = require("../notification/NotificationService");

const RANK_THRESHOLDS = [
  { rank: "Bronze", minPoints: 0 },
  { rank: "Silver", minPoints: 500 },
  { rank: "Gold", minPoints: 2000 },
  { rank: "Diamond", minPoints: 5000 },
];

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

  return {
    errCode: 0,
    data: {
      points,
      rank,
      nextRank: isMaxTier ? null : nextTier.rank,
      pointsToNextRank: isMaxTier ? 0 : Math.max(0, nextTier.minPoints - points),
      tiers: RANK_THRESHOLDS,
    },
  };
};

const getLoyaltyHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const { rows, count } = await db.LoyaltyTransaction.findAndCountAll({
    where: { userId },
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

const listRewards = async ({ includeInactive = false } = {}) => {
  const where = includeInactive ? {} : { isActive: true };
  const items = await db.LoyaltyReward.findAll({
    where,
    include: [{ model: db.Voucher, as: "voucher", attributes: ["id", "code", "name", "type", "value", "endDate"] }],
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

const createReward = async (payload) => {
  const item = await db.LoyaltyReward.create({
    title: payload.title,
    description: payload.description || null,
    pointsCost: payload.pointsCost,
    voucherId: payload.voucherId || null,
    stock: payload.stock ?? 0,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
  });
  return { errCode: 0, statusCode: 201, data: item };
};

const updateReward = async (id, payload) => {
  const item = await db.LoyaltyReward.findByPk(id);
  if (!item) return { errCode: 1, statusCode: 404, errMessage: "REWARD_NOT_FOUND" };
  await item.update({
    title: payload.title ?? item.title,
    description: payload.description !== undefined ? payload.description : item.description,
    pointsCost: payload.pointsCost ?? item.pointsCost,
    voucherId: payload.voucherId !== undefined ? payload.voucherId : item.voucherId,
    stock: payload.stock ?? item.stock,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : item.isActive,
  });
  return { errCode: 0, data: item };
};

const deleteReward = async (id) => {
  const item = await db.LoyaltyReward.findByPk(id);
  if (!item) return { errCode: 1, statusCode: 404, errMessage: "REWARD_NOT_FOUND" };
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
    const nextRank = calculateRankFromPoints(balanceAfter);
    await user.update({ points: balanceAfter, rank: nextRank }, { transaction: t });

    const tx = await db.LoyaltyTransaction.create(
      {
        userId: user.id,
        type: "adjust",
        points: delta,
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
          status: "success",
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
  listRewards,
  redeemReward,
  createReward,
  updateReward,
  deleteReward,
  adjustUserPoints,
};
