const express = require("express");
const { z } = require("zod");
const router = express.Router();
const InventoryLogController = require("../controllers/InventoryLogController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { adminMutationLimiter } = require("../middleware/rateLimiter");

const adjustStockSchema = z.object({
  body: z.object({
    productId: z.coerce.number().int().positive(),
    variantId: z.coerce.number().int().positive().nullable().optional(),
    changeAmount: z.coerce.number().int().refine((v) => v !== 0, "INVALID_STOCK_DELTA"),
    note: z.string().trim().min(2).max(500),
  }),
});

const batchAdjustStockSchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          productId: z.coerce.number().int().positive(),
          variantId: z.coerce.number().int().positive().nullable().optional(),
          changeAmount: z.coerce.number().int().refine((v) => v !== 0, "INVALID_STOCK_DELTA"),
        }),
      )
      .min(1)
      .max(50),
    note: z.string().trim().min(2).max(500),
  }),
});

router.get(
  "/overview",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVENTORY_READ),
  InventoryLogController.handleGetInventoryOverview,
);
router.get(
  "/stock",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVENTORY_READ),
  InventoryLogController.handleGetStockSnapshot,
);
router.get("/", authenticateToken, authorizePermission(PERMISSIONS.INVENTORY_READ), InventoryLogController.handleGetInventoryLogs);
router.post(
  "/adjust",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVENTORY_MANAGE),
  adminMutationLimiter,
  validate(adjustStockSchema),
  InventoryLogController.handleAdjustStock,
);
router.post(
  "/batch-adjust",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVENTORY_MANAGE),
  adminMutationLimiter,
  validate(batchAdjustStockSchema),
  InventoryLogController.handleBatchAdjustStock,
);

module.exports = router;
