const express = require("express");
const router = express.Router();
const AuditLogController = require("../controllers/AuditLogController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");

router.get("/", authenticateToken, authorizePermission(PERMISSIONS.AUDIT_LOGS_VIEW), AuditLogController.handleGetAuditLogs);

module.exports = router;
