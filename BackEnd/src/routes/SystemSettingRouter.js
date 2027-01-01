const express = require("express");
const router = express.Router();
const SystemSettingController = require("../controllers/SystemSettingController");
const {
  authenticateToken,
  authorizeRole,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");
const {
  updateSystemSettingSchema,
  bulkSystemSettingSchema,
  toggleOtpSchema,
  emptyActionSchema,
} = require("../utils/zodSchemas");

// Public routes (cho frontend khách hàng đọc các setting public như requireOtp)
router.get("/public", SystemSettingController.handleGetPublicSettings);

// Admin routes: đọc theo quyền SETTINGS_MANAGE, thay đổi bảo mật hệ thống bắt buộc root
router.get(
  "/admin/all",
  authenticateToken,
  authorizePermission(PERMISSIONS.SETTINGS_MANAGE),
  SystemSettingController.handleGetAllSettings
);

router.post(
  "/admin/update",
  authenticateToken,
  authorizeRole(["root"]),
  adminMutationLimiter,
  validate(updateSystemSettingSchema),
  SystemSettingController.handleUpdateSetting
);

router.post(
  "/admin/toggle-otp",
  authenticateToken,
  authorizeRole(["root"]),
  adminMutationLimiter,
  validate(toggleOtpSchema),
  SystemSettingController.handleToggleOtpSetting
);

router.post(
  "/admin/bulk-update",
  authenticateToken,
  authorizeRole(["root"]),
  adminMutationLimiter,
  validate(bulkSystemSettingSchema),
  SystemSettingController.handleBulkUpdateSettings
);

router.post(
  "/admin/flush-cache",
  authenticateToken,
  authorizeRole(["root"]),
  adminMutationLimiter,
  validate(emptyActionSchema),
  SystemSettingController.handleFlushRedisCache
);

router.get(
  "/admin/health",
  authenticateToken,
  authorizePermission(PERMISSIONS.SETTINGS_MANAGE),
  SystemSettingController.handleGetSystemHealth
);

module.exports = router;
