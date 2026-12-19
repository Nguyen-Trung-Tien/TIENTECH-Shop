const express = require("express");
const router = express.Router();
const AuditLogController = require("../controllers/AuditLogController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");

router.get("/", authenticateToken, authorizeRole(["admin"]), AuditLogController.handleGetAuditLogs);

module.exports = router;
