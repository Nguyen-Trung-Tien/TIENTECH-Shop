const express = require("express");
const { z } = require("zod");
const router = express.Router();
const ShippingController = require("../controllers/ShippingController");
const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");

const calculateFeeSchema = z.object({
  body: z.object({
    provider: z.enum(["ghn", "ghtk"]).optional(),
    province: z.string().trim().min(1).max(120),
    weightGrams: z.coerce.number().int().positive().max(100000).optional(),
    orderTotal: z.coerce.number().min(0).optional(),
  }),
});

const createShipmentSchema = z.object({
  params: z.object({ orderId: z.coerce.number().int().positive() }),
  body: z.object({ provider: z.enum(["ghn", "ghtk"]).optional() }),
});

router.post(
  "/calculate-fee",
  optionalAuthenticateToken,
  validate(calculateFeeSchema),
  ShippingController.handleCalculateFee,
);

router.post(
  "/admin/create-shipment/:orderId",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  adminMutationLimiter,
  validate(createShipmentSchema),
  ShippingController.handleCreateShipment,
);

router.post("/webhook/:provider", ShippingController.handleWebhook);

module.exports = router;
