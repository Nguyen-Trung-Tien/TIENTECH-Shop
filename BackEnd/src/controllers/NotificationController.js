const NotificationService = require("../services/notification/NotificationService");
const { isAdminRole } = require("../config/rbac");
const { handleResponse, handleError, sendError } = require("../utils/controllerHelper");

const handleGetNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10, type = null } = req.query;
    const userId = req.user.id;
    const role = req.user.role;
    const result = await NotificationService.getNotifications(
      userId,
      role,
      +page,
      +limit,
      type
    );
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleGetNotifications");
  }
};

const handleMarkAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role;
    const result = await NotificationService.markAsRead(id, userId, role);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleMarkAsRead");
  }
};

const handleMarkAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const result = await NotificationService.markAllAsRead(userId, role);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleMarkAllAsRead");
  }
};

const handleDeleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role;
    const result = await NotificationService.deleteNotification(id, userId, role);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleDeleteNotification");
  }
};

const handleClearAllNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const result = await NotificationService.clearAllNotifications(userId, role);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleClearAllNotifications");
  }
};

const handleSendBroadcastNotification = async (req, res) => {
  try {
    if (!isAdminRole(req.user.role)) {
      return sendError(res, "FORBIDDEN_ROLE", 403, []);
    }

    const { title, message, type, link, targetUrl, target, targetUserId } = req.body;
    if (!title || !message) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: !title ? "title" : "message", issue: "REQUIRED" },
      ]);
    }

    const io = req.app.get("io");
    const result = await NotificationService.sendBroadcastNotification(
      { title, message, type, link: link || targetUrl || "", target, targetUserId },
      io
    );
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleSendBroadcastNotification");
  }
};

module.exports = {
  handleGetNotifications,
  handleMarkAsRead,
  handleMarkAllAsRead,
  handleDeleteNotification,
  handleClearAllNotifications,
  handleSendBroadcastNotification,
};
