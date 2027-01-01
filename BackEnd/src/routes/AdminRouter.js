const express = require("express");
const router = express.Router();
const AdminController = require("../controllers/AdminController");
const {
  authenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { adminMutationLimiter, aiApiLimiter } = require("../middleware/rateLimiter");
const { aiQuotaGuard } = require("../middleware/aiQuotaMiddleware");
const {
  generateDescriptionSchema,
  syncEmbeddingsSchema,
  emptyActionSchema,
} = require("../utils/zodSchemas");

router.get(
  "/dashboard",
  authenticateToken,
  authorizePermission(PERMISSIONS.DASHBOARD_VIEW),
  AdminController.getDashboard
);

router.get(
  "/counters",
  authenticateToken,
  authorizePermission(PERMISSIONS.DASHBOARD_VIEW),
  AdminController.getAdminCounters
);

router.get(
  "/export-revenue",
  authenticateToken,
  authorizePermission(PERMISSIONS.REVENUE_VIEW),
  AdminController.handleExportRevenue
);

router.get(
  "/ai-insights",
  authenticateToken,
  authorizePermission(PERMISSIONS.DASHBOARD_VIEW),
  aiApiLimiter,
  aiQuotaGuard(),
  AdminController.handleAIInsights
);

router.post(
  "/generate-description",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(generateDescriptionSchema),
  AdminController.handleGenerateDescription
);

router.get(
  "/revenue-forecast",
  authenticateToken,
  authorizePermission(PERMISSIONS.REVENUE_VIEW),
  aiApiLimiter,
  aiQuotaGuard(),
  AdminController.handleRevenueForecast
);

router.get(
  "/global-search",
  authenticateToken,
  authorizePermission(PERMISSIONS.DASHBOARD_VIEW),
  AdminController.handleGlobalSearch
);

router.get(
  "/vector-status",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  AdminController.handleGetVectorStatus
);

router.post(
  "/sync-embeddings",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(syncEmbeddingsSchema),
  AdminController.handleSyncEmbeddings
);

router.post(
  "/vector-reload",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  validate(emptyActionSchema),
  AdminController.handleReloadVectorIndex
);

module.exports = router;
