const express = require("express");
const { z } = require("zod");
const router = express.Router();
const LiveChatController = require("../controllers/LiveChatController");
const { authenticateToken, optionalAuthenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { sessionIdParamSchema } = require("../validators/common.validator");
const { generalLimiter, liveChatUploadLimiter } = require("../middleware/rateLimiter");
const upload = require("./multer");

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

const attachmentSchema = z.object({
  url: z.string().url().max(500),
  publicId: z.string().max(255).optional().nullable(),
  mimeType: z.string().max(64).optional(),
  fileName: z.string().max(120).optional(),
  size: z.number().nonnegative().optional(),
});

const sendMessageSchema = z.object({
  params: sessionIdParamSchema.shape.params,
  body: z
    .object({
      content: z.string().trim().max(2000).optional().default(""),
      attachments: z.array(attachmentSchema).max(3).optional().default([]),
      guestToken: z.string().optional().nullable(),
    })
    .refine(
      (data) => Boolean((data.content && data.content.length > 0) || (data.attachments && data.attachments.length > 0)),
      { message: "MESSAGE_CONTENT_OR_ATTACHMENT_REQUIRED" }
    ),
});

const bulkDeleteSchema = z.object({
  body: z.object({
    sessionIds: z.array(z.string().uuid("sessionId không hợp lệ.")).min(1).max(50),
  }),
});

router.post("/handoff", optionalAuthenticateToken, generalLimiter, validate(handoffSchema), LiveChatController.handleCreateHandoff);
router.post("/attachments", optionalAuthenticateToken, liveChatUploadLimiter, upload.single("file"), LiveChatController.handleUploadAttachment);
router.get("/admin/sessions", authenticateToken, authorizePermission(PERMISSIONS.LIVE_CHAT_MANAGE), LiveChatController.handleListSessions);
router.post("/admin/bulk-delete", authenticateToken, authorizePermission(PERMISSIONS.LIVE_CHAT_MANAGE), validate(bulkDeleteSchema), LiveChatController.handleBulkDeleteSessions);
router.post("/:sessionId/assign", authenticateToken, authorizePermission(PERMISSIONS.LIVE_CHAT_MANAGE), validate(sessionIdParamSchema), LiveChatController.handleAssignSession);
router.get("/:sessionId/messages", optionalAuthenticateToken, validate(sessionIdParamSchema), LiveChatController.handleGetMessages);
router.post("/:sessionId/messages", optionalAuthenticateToken, validate(sendMessageSchema), LiveChatController.handleSendMessage);
router.post("/:sessionId/close", optionalAuthenticateToken, validate(sessionIdParamSchema), LiveChatController.handleCloseSession);
router.delete("/:sessionId", authenticateToken, authorizePermission(PERMISSIONS.LIVE_CHAT_MANAGE), validate(sessionIdParamSchema), LiveChatController.handleDeleteSession);

module.exports = router;
