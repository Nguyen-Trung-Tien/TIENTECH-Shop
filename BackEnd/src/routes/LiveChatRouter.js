const express = require("express");
const { z } = require("zod");
const router = express.Router();
const LiveChatController = require("../controllers/LiveChatController");
const { authenticateToken, optionalAuthenticateToken, authorizeRole } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { sessionIdParamSchema } = require("../validators/common.validator");
const { generalLimiter } = require("../middleware/rateLimiter");

const handoffSchema = z.object({
  body: z.object({
    customerName: z.string().trim().max(120).optional(),
    aiContextSummary: z.string().trim().max(2000).optional(),
    initialHistory: z
      .array(
        z.object({
          role: z.string(),
          content: z.string(),
        })
      )
      .max(20)
      .optional(),
  }),
});

const sendMessageSchema = z.object({
  params: sessionIdParamSchema.shape.params,
  body: z.object({
    content: z.string().trim().min(1, "Vui lòng nhập nội dung tin nhắn.").max(2000),
    guestToken: z.string().optional().nullable(),
  }),
});

const bulkDeleteSchema = z.object({
  body: z.object({
    sessionIds: z.array(z.string().uuid("sessionId không hợp lệ.")).min(1).max(50),
  }),
});

router.post("/handoff", optionalAuthenticateToken, generalLimiter, validate(handoffSchema), LiveChatController.handleCreateHandoff);
router.get("/admin/sessions", authenticateToken, authorizeRole(["admin"]), LiveChatController.handleListSessions);
router.post("/admin/bulk-delete", authenticateToken, authorizeRole(["admin"]), validate(bulkDeleteSchema), LiveChatController.handleBulkDeleteSessions);
router.post("/:sessionId/assign", authenticateToken, authorizeRole(["admin"]), validate(sessionIdParamSchema), LiveChatController.handleAssignSession);
router.get("/:sessionId/messages", optionalAuthenticateToken, validate(sessionIdParamSchema), LiveChatController.handleGetMessages);
router.post("/:sessionId/messages", optionalAuthenticateToken, validate(sendMessageSchema), LiveChatController.handleSendMessage);
router.post("/:sessionId/close", optionalAuthenticateToken, validate(sessionIdParamSchema), LiveChatController.handleCloseSession);
router.delete("/:sessionId", authenticateToken, authorizeRole(["admin"]), validate(sessionIdParamSchema), LiveChatController.handleDeleteSession);

module.exports = router;
