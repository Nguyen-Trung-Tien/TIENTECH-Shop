const SystemSettingService = require("../services/system/SystemSettingService");
const { handleError, handleResponse } = require("../utils/controllerHelper");

class SystemSettingController {
  async handleGetPublicSettings(req, res) {
    try {
      const result = await SystemSettingService.getPublicSettings();
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleGetPublicSettings");
    }
  }

  async handleGetAllSettings(req, res) {
    try {
      const result = await SystemSettingService.getAllSettings();
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleGetAllSettings");
    }
  }

  async handleUpdateSetting(req, res) {
    try {
      const { key, value, description, category, isPublic } = req.body;
      if (!key || value === undefined) {
        return handleResponse(res, {
          errCode: 1,
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: [{ field: !key ? "key" : "value", issue: "REQUIRED" }],
        });
      }

      const result = await SystemSettingService.setSetting(
        key,
        value,
        description,
        category,
        isPublic
      );
      if (result?.errCode === 0 && req.user?.id) {
        const db = require("../models");
        const isSecret = /(SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY|WEBHOOK_KEY)/i.test(String(key));
        db.AuditLog?.create({
          adminId: req.user.id,
          action: "SYSTEM_SETTING_UPDATED",
          newState: { key, value: isSecret ? "********" : String(value) },
          status: "SUCCESS",
        }).catch(() => {});
      }
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleUpdateSetting");
    }
  }

  async handleToggleOtpSetting(req, res) {
    try {
      const { enabled } = req.body;
      if (enabled === undefined) {
        return handleResponse(res, {
          errCode: 1,
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: [{ field: "enabled", issue: "REQUIRED" }],
        });
      }

      const isEnabled = enabled === true || enabled === "true";
      await SystemSettingService.setSetting(
        "REQUIRE_OTP_VERIFICATION",
        isEnabled ? "true" : "false",
        "Yêu cầu người dùng xác thực mã OTP qua Email khi đăng ký tài khoản mới",
        "auth",
        true
      );

      return handleResponse(res, {
        errCode: 0,
        data: {
          requireOtp: isEnabled,
        },
      });
    } catch (e) {
      return handleError(res, e, "handleToggleOtpSetting");
    }
  }

  async handleBulkUpdateSettings(req, res) {
    try {
      const { settings } = req.body;
      if (!Array.isArray(settings)) {
        return handleResponse(res, {
          errCode: 1,
          statusCode: 400,
          code: "VALIDATION_ERROR",
          details: [{ field: "settings", issue: "MUST_BE_ARRAY" }],
        });
      }

      const result = await SystemSettingService.bulkSetSettings(settings);
      if (result?.errCode === 0 && req.user?.id) {
        const db = require("../models");
        db.AuditLog?.create({
          adminId: req.user.id,
          action: "SYSTEM_SETTINGS_BULK_UPDATED",
          newState: { keys: settings.map((s) => s?.key).filter(Boolean) },
          status: "SUCCESS",
        }).catch(() => {});
      }
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleBulkUpdateSettings");
    }
  }

  async handleFlushRedisCache(req, res) {
    try {
      const result = await SystemSettingService.flushCache();
      if (result?.errCode === 0 && req.user?.id) {
        const db = require("../models");
        db.AuditLog?.create({
          adminId: req.user.id,
          action: "SYSTEM_CACHE_FLUSHED",
          newState: { clearedPatterns: result?.data?.clearedPatterns || [] },
          status: "SUCCESS",
        }).catch(() => {});
      }
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleFlushRedisCache");
    }
  }

  async handleGetSystemHealth(req, res) {
    try {
      const result = await SystemSettingService.getSystemHealth();
      return handleResponse(res, result);
    } catch (e) {
      return handleError(res, e, "handleGetSystemHealth");
    }
  }
}

module.exports = new SystemSettingController();
