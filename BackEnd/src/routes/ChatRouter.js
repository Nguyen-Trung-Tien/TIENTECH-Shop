const express = require("express");
const router = express.Router();
const AIController = require("../controllers/AIController");
const { aiApiLimiter } = require("../middleware/rateLimiter");
const { aiQuotaGuard } = require("../middleware/aiQuotaMiddleware");
const { optionalAuthenticateToken } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const {
  chatAskSchema,
  chatVisualSearchSchema,
  chatPredictSchema,
  chatFengShuiSchema,
} = require("../utils/zodSchemas");

router.post(
  "/ask",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(chatAskSchema),
  AIController.handleChat,
);
router.post(
  "/visual-search",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(chatVisualSearchSchema),
  AIController.handleVisualSearch,
);
router.post(
  "/predict",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(chatPredictSchema),
  AIController.handlePricePredict,
);

router.get("/fengshui-detail", AIController.handleGetFengShuiDetail);
router.post(
  "/fengshui",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(chatFengShuiSchema),
  AIController.handleFengShuiChat,
);

module.exports = router;
