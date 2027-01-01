const express = require("express");
const { z } = require("zod");
const router = express.Router();
const TradeInController = require("../controllers/TradeInController");
const { authenticateToken, optionalAuthenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { aiApiLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");
const { aiQuotaGuard } = require("../middleware/aiQuotaMiddleware");

const estimateSchema = z.object({
  body: z.object({
    deviceCategory: z.string().trim().min(2).max(60),
    deviceModel: z.string().trim().min(2, "Vui lòng nhập tên dòng máy.").max(160),
    storageCapacity: z.string().trim().max(60).optional().nullable(),
    conditionGrade: z.enum(["like_new", "good", "fair", "damaged"]),
    conditionNotes: z.string().trim().max(1000).optional().nullable(),
  }),
});

const createTradeInSchema = z.object({
  body: estimateSchema.shape.body.extend({
    customerName: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(120),
    customerPhone: z.string().trim().min(8, "Số điện thoại không hợp lệ.").max(20),
    images: z.array(z.string().url()).max(5).optional(),
    targetProductId: z.coerce.number().int().positive().optional().nullable(),
  }),
});

const updateQuoteSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(["pending", "quoted", "accepted", "completed", "rejected"]).optional(),
    finalOfferPrice: z.coerce.number().nonnegative().optional().nullable(),
  }),
});

router.post("/estimate", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), validate(estimateSchema), TradeInController.handleEstimateTradeIn);
router.post("/request", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), validate(createTradeInSchema), TradeInController.handleCreateTradeInRequest);
router.get("/my-requests", authenticateToken, TradeInController.handleGetMyTradeInRequests);
router.get("/admin/all", authenticateToken, authorizePermission(PERMISSIONS.TRADE_IN_READ), TradeInController.handleGetAllTradeInRequests);
const deleteTradeInSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

router.put("/admin/:id", authenticateToken, authorizePermission(PERMISSIONS.TRADE_IN_MANAGE), adminMutationLimiter, validate(updateQuoteSchema), TradeInController.handleUpdateTradeInQuote);
router.delete("/admin/:id", authenticateToken, authorizePermission(PERMISSIONS.TRADE_IN_MANAGE), adminMutationLimiter, validate(deleteTradeInSchema), TradeInController.handleDeleteTradeInRequest);

module.exports = router;
