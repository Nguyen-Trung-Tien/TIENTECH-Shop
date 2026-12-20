const express = require("express");
const { z } = require("zod");
const router = express.Router();
const LoyaltyController = require("../controllers/LoyaltyController");
const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { idempotencyGuard } = require("../middleware/idempotencyMiddleware");
const { validate } = require("../middleware/zodMiddleware");

const redeemSchema = z.object({
  body: z.object({ rewardId: z.coerce.number().int().positive() }),
});

const rewardSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(150),
    description: z.string().trim().max(500).optional().nullable(),
    pointsCost: z.coerce.number().int().positive(),
    voucherId: z.coerce.number().int().positive().optional().nullable(),
    stock: z.coerce.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
});

const updateRewardSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: rewardSchema.shape.body.partial(),
});

const adjustPointsSchema = z.object({
  body: z.object({
    userId: z.coerce.number().int().positive(),
    points: z.coerce.number().int().refine((n) => n !== 0, "Điểm điều chỉnh phải khác 0"),
    reason: z.string().trim().min(2).max(255).optional(),
  }),
});

router.get("/summary", authenticateToken, LoyaltyController.handleGetSummary);
router.get("/history", authenticateToken, LoyaltyController.handleGetHistory);
router.get("/rewards", optionalAuthenticateToken, LoyaltyController.handleListRewards);
router.post(
  "/redeem",
  authenticateToken,
  idempotencyGuard({ required: true }),
  validate(redeemSchema),
  LoyaltyController.handleRedeem,
);

router.post(
  "/admin/rewards",
  authenticateToken,
  authorizePermission(PERMISSIONS.LOYALTY_MANAGE),
  adminMutationLimiter,
  validate(rewardSchema),
  LoyaltyController.handleCreateReward,
);
router.put(
  "/admin/rewards/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.LOYALTY_MANAGE),
  adminMutationLimiter,
  validate(updateRewardSchema),
  LoyaltyController.handleUpdateReward,
);
router.delete(
  "/admin/rewards/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.LOYALTY_MANAGE),
  adminMutationLimiter,
  LoyaltyController.handleDeleteReward,
);
router.post(
  "/admin/adjust-points",
  authenticateToken,
  authorizePermission(PERMISSIONS.LOYALTY_MANAGE),
  adminMutationLimiter,
  validate(adjustPointsSchema),
  LoyaltyController.handleAdjustPoints,
);

module.exports = router;
