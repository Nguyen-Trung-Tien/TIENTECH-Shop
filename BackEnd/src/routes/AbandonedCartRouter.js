const express = require("express");
const { z } = require("zod");
const router = express.Router();
const AbandonedCartController = require("../controllers/AbandonedCartController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");

const cartIdSchema = z.object({
  params: z.object({ cartId: z.coerce.number().int().positive() }),
});

router.get("/", authenticateToken, authorizeRole(["admin"]), AbandonedCartController.handleGetAbandonedCarts);
router.post(
  "/send-reminders",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  AbandonedCartController.handleRunReminders,
);
const idParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

router.post(
  "/:cartId/remind",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(cartIdSchema),
  AbandonedCartController.handleSendCartReminder,
);
router.delete(
  "/:id",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(idParamSchema),
  AbandonedCartController.handleDeleteAbandonedCartLog,
);

module.exports = router;
