const express = require("express");
const { z } = require("zod");
const router = express.Router();
const AlertController = require("../controllers/AlertController");
const { authenticateToken } = require("../middleware/authMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { idParamSchema } = require("../utils/zodSchemas");

const subscribeAlertSchema = z.object({
  body: z.object({
    productId: z.coerce.number().int().positive("Mã sản phẩm không hợp lệ."),
    variantId: z.coerce.number().int().positive().nullable().optional(),
    alertType: z.enum(["price_drop", "back_in_stock"]),
    targetPrice: z.coerce.number().nonnegative().nullable().optional(),
  }),
});

router.get("/my-alerts", authenticateToken, AlertController.handleGetMyAlerts);
router.post("/subscribe", authenticateToken, validate(subscribeAlertSchema), AlertController.handleSubscribeAlert);
router.delete(
  "/:id",
  authenticateToken,
  validate(idParamSchema),
  checkResourceOwnership("ProductAlert", "id", "userId", { allowAdminBypass: false }),
  AlertController.handleUnsubscribeAlert,
);

module.exports = router;
