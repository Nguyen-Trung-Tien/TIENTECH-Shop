const express = require("express");
const router = express.Router();
const NotificationController = require("../controllers/NotificationController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const {
  broadcastNotificationSchema,
  idParamSchema,
  emptyActionSchema,
} = require("../utils/zodSchemas");

router.get("/all", authenticateToken, NotificationController.handleGetNotifications);
router.put(
  "/mark-read/:id",
  authenticateToken,
  validate(idParamSchema),
  checkResourceOwnership("Notification", "id", "userId"),
  NotificationController.handleMarkAsRead,
);
router.put("/mark-all-read", authenticateToken, validate(emptyActionSchema), NotificationController.handleMarkAllAsRead);
router.delete(
  "/delete/:id",
  authenticateToken,
  validate(idParamSchema),
  checkResourceOwnership("Notification", "id", "userId"),
  NotificationController.handleDeleteNotification,
);
router.delete("/clear-all", authenticateToken, validate(emptyActionSchema), NotificationController.handleClearAllNotifications);
router.post(
  "/send-broadcast",
  authenticateToken,
  authorizeRole(["admin"]),
  adminMutationLimiter,
  validate(broadcastNotificationSchema),
  NotificationController.handleSendBroadcastNotification
);

module.exports = router;
