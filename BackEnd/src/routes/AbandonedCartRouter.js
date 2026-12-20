const express = require("express");
const { z } = require("zod");
const router = express.Router();
const AbandonedCartController = require("../controllers/AbandonedCartController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");

const cartIdSchema = z.object({
  params: z.object({ cartId: z.coerce.number().int().positive() }),
});

router.get("/", authenticateToken, authorizePermission(PERMISSIONS.ABANDONED_CARTS_MANAGE), AbandonedCartController.handleGetAbandonedCarts);
router.post(
  "/send-reminders",
  authenticateToken,
  authorizePermission(PERMISSIONS.ABANDONED_CARTS_MANAGE),
  adminMutationLimiter,
  AbandonedCartController.handleRunReminders,
);
const idParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

router.post(
  "/:cartId/remind",
  authenticateToken,
  authorizePermission(PERMISSIONS.ABANDONED_CARTS_MANAGE),
  adminMutationLimiter,
  validate(cartIdSchema),
  AbandonedCartController.handleSendCartReminder,
);
router.delete(
  "/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ABANDONED_CARTS_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  AbandonedCartController.handleDeleteAbandonedCartLog,
);

module.exports = router;
