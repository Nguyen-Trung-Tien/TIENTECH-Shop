const LiveChatService = require("../services/chat/LiveChatService");
const { hasPermission, PERMISSIONS } = require("../config/rbac");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleCreateHandoff = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await LiveChatService.createHandoffSession(
      {
        userId: req.user?.id || null,
        customerName: req.body.customerName || req.user?.username || "Khách hàng",
        aiContextSummary: req.body.aiContextSummary || "",
        initialHistory: req.body.initialHistory || [],
      },
      io
    );
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleCreateHandoff");
  }
};

const handleListSessions = async (req, res) => {
  try {
    const result = await LiveChatService.listSessions({
      status: req.query.status,
      adminId: req.query.mine === "true" ? req.user.id : null,
      page: req.query.page,
      limit: req.query.limit,
    });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleListSessions");
  }
};

const handleAssignSession = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await LiveChatService.assignSession(req.params.sessionId, req.user.id, io);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleAssignSession");
  }
};

const handleGetMessages = async (req, res) => {
  try {
    const isAdmin = Boolean(req.user && hasPermission(req.user.role, PERMISSIONS.LIVE_CHAT_MANAGE));
    const result = await LiveChatService.getMessages(req.params.sessionId, {
      userId: req.user?.id || null,
      guestToken: req.headers["x-chat-guest-token"] || req.query.guestToken || null,
      isAdmin,
    });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetMessages");
  }
};

const handleUploadAttachment = async (req, res) => {
  try {
    const result = await LiveChatService.uploadAttachment(req.file, {
      userId: req.user?.id || null,
      sessionId: req.body?.sessionId || req.headers["x-chat-session-id"] || null,
      guestToken: req.headers["x-chat-guest-token"] || req.body?.guestToken || null,
    });
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleUploadAttachment");
  }
};

const handleSendMessage = async (req, res) => {
  try {
    const io = req.app.get("io");
    const isAdmin = Boolean(req.user && hasPermission(req.user.role, PERMISSIONS.LIVE_CHAT_MANAGE));
    const result = await LiveChatService.sendMessage(
      {
        sessionId: req.params.sessionId,
        senderRole: isAdmin ? "agent" : "user",
        senderId: req.user?.id || null,
        guestToken: req.headers["x-chat-guest-token"] || req.body.guestToken || null,
        content: req.body.content,
        attachments: req.body.attachments || [],
        isAdmin,
      },
      io
    );
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleSendMessage");
  }
};

const handleCloseSession = async (req, res) => {
  try {
    const io = req.app.get("io");
    const isAdmin = Boolean(req.user && hasPermission(req.user.role, PERMISSIONS.LIVE_CHAT_MANAGE));
    const result = await LiveChatService.closeSession(
      req.params.sessionId,
      {
        userId: req.user?.id || null,
        guestToken: req.headers["x-chat-guest-token"] || req.body?.guestToken || null,
        isAdmin,
      },
      io
    );
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleCloseSession");
  }
};

const handleDeleteSession = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await LiveChatService.deleteSession(req.params.sessionId, io);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleDeleteSession");
  }
};

const handleBulkDeleteSessions = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await LiveChatService.bulkDeleteSessions(req.body.sessionIds, io);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleBulkDeleteSessions");
  }
};

module.exports = {
  handleCreateHandoff,
  handleListSessions,
  handleAssignSession,
  handleGetMessages,
  handleUploadAttachment,
  handleSendMessage,
  handleCloseSession,
  handleDeleteSession,
  handleBulkDeleteSessions,
};
