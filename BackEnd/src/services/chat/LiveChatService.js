const logger = require("../../utils/logger");
const crypto = require("crypto");
const db = require("../../models");
const { stripHtmlServer } = require("../../utils/htmlSanitizer");
const { getPagination, getPagingData } = require("../../utils/paginationHelper");
const NotificationService = require("../notification/NotificationService");
const MediaService = require("../common/MediaService");

const MAX_ATTACHMENTS_PER_MESSAGE = 3;
const ALLOWED_ATTACHMENT_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

const sanitizeAttachments = (raw) => {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_ATTACHMENTS_PER_MESSAGE)
    .filter((item) => item && typeof item.url === "string" && /^https?:\/\//i.test(item.url.trim()))
    .map((item) => ({
      url: String(item.url).trim().slice(0, 500),
      publicId: item.publicId ? String(item.publicId).slice(0, 255) : null,
      mimeType: ALLOWED_ATTACHMENT_MIMES.has(String(item.mimeType || "").toLowerCase())
        ? String(item.mimeType).toLowerCase()
        : "image/jpeg",
      fileName: stripHtmlServer(String(item.fileName || "attachment")).slice(0, 120),
      size: Number.isFinite(Number(item.size)) ? Math.max(0, Number(item.size)) : 0,
    }));
};

class LiveChatService {
  async createHandoffSession({ userId = null, customerName = "Khách hàng", aiContextSummary = "", initialHistory = [] }, io = null) {
    const t = await db.sequelize.transaction();
    try {
      const guestToken = userId ? null : crypto.randomBytes(16).toString("hex");
      const session = await db.ChatSession.create(
        {
          userId,
          guestToken,
          customerName: stripHtmlServer(customerName || "Khách hàng").slice(0, 120),
          status: "waiting_agent",
          aiContextSummary: stripHtmlServer(aiContextSummary || "").slice(0, 2000),
          lastMessageAt: new Date(),
        },
        { transaction: t }
      );

      const historyRows = Array.isArray(initialHistory)
        ? initialHistory
            .slice(-10)
            .filter((m) => m && m.content)
            .map((m) => ({
              sessionId: session.id,
              senderRole: m.role === "user" ? "user" : "ai",
              senderId: m.role === "user" ? userId : null,
              content: stripHtmlServer(String(m.content)).slice(0, 2000),
              isRead: true,
            }))
        : [];

      historyRows.push({
        sessionId: session.id,
        senderRole: "system",
        senderId: null,
        content: "Khách hàng đã yêu cầu kết nối với nhân viên CSKH.",
        isRead: false,
      });

      await db.ChatMessage.bulkCreate(historyRows, { transaction: t });
      await t.commit();

      if (io) {
        io.to("admin_room").emit("chat:new_handoff", {
          sessionId: session.id,
          customerName: session.customerName,
          aiContextSummary: session.aiContextSummary,
          createdAt: session.createdAt,
        });
      }

      NotificationService.createNotification(
        {
          userId: null,
          title: "Yêu cầu hỗ trợ CSKH mới",
          message: `${session.customerName || "Khách hàng"} vừa yêu cầu kết nối nhân viên tư vấn.${session.aiContextSummary ? ` (${session.aiContextSummary.slice(0, 120)})` : ""}`,
          type: "system",
          link: "/admin/live-chat",
          metadata: {
            sessionId: session.id,
            customerName: session.customerName,
            event: "live_chat_handoff",
          },
        },
        null,
        io
      ).catch((nErr) =>
        logger.warn("[LiveChat] Failed to create admin notification:", nErr?.message)
      );

      return {
        errCode: 0,
        errMessage: "Đã chuyển tiếp sang hàng đợi CSKH.",
        data: { session, guestToken },
      };
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }

  async listSessions({ status = "all", adminId = null, page = 1, limit = 10 } = {}) {
    const where = {};
    if (status && status !== "all") {
      where.status = status;
    }
    if (adminId) {
      where.assignedAdminId = adminId;
    }
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);
    const safePage = Math.max(parseInt(page, 10) || 1, 1);
    const { offset, limit: queryLimit } = getPagination(safePage, safeLimit);

    const result = await db.ChatSession.findAndCountAll({
      where,
      order: [["lastMessageAt", "DESC"]],
      offset,
      limit: queryLimit,
      include: [
        { model: db.User, as: "user", attributes: ["id", "username", "email", "avatar"] },
        { model: db.User, as: "assignedAdmin", attributes: ["id", "username"] },
      ],
    });
    const paging = getPagingData(result, safePage, queryLimit);
    return {
      errCode: 0,
      data: paging.rows,
      pagination: {
        totalItems: paging.totalItems,
        totalPages: Math.max(paging.totalPages, 1),
        currentPage: paging.currentPage,
        limit: queryLimit,
      },
    };
  }

  async assignSession(sessionId, adminId, io = null) {
    const t = await db.sequelize.transaction();
    try {
      const session = await db.ChatSession.findByPk(sessionId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!session) {
        await t.rollback();
        return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
      }
      if (session.status === "closed") {
        await t.rollback();
        return { errCode: 2, statusCode: 400, errMessage: "Phiên chat này đã đóng." };
      }
      if (session.status === "active_agent" && session.assignedAdminId && session.assignedAdminId !== adminId) {
        await t.rollback();
        return { errCode: 3, statusCode: 409, errMessage: "Phiên chat đã được nhân viên khác tiếp nhận." };
      }

      await session.update(
        {
          assignedAdminId: adminId,
          status: "active_agent",
          lastMessageAt: new Date(),
        },
        { transaction: t }
      );

      const sysMsg = await db.ChatMessage.create(
        {
          sessionId: session.id,
          senderRole: "system",
          senderId: adminId,
          content: "Nhân viên tư vấn TIENTECH đã tham gia cuộc trò chuyện.",
          isRead: false,
        },
        { transaction: t }
      );

      await t.commit();

      if (io) {
        io.to(`chat_session_${session.id}`).emit("chat:agent_assigned", {
          sessionId: session.id,
          assignedAdminId: adminId,
          systemMessage: sysMsg,
        });
        io.to("admin_room").emit("chat:session_updated", {
          sessionId: session.id,
          status: "active_agent",
          assignedAdminId: adminId,
        });
      }

      return { errCode: 0, errMessage: "Đã tiếp nhận phiên chat.", data: session };
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }

  _safeTokenEqual(expected, actual) {
    if (!expected || !actual) return false;
    const a = Buffer.from(String(expected), "utf8");
    const b = Buffer.from(String(actual), "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  async getMessages(sessionId, { userId = null, guestToken = null, isAdmin = false } = {}) {
    const session = await db.ChatSession.findByPk(sessionId);
    if (!session) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
    }

    const isOwner =
      (userId && session.userId && String(session.userId) === String(userId)) ||
      this._safeTokenEqual(session.guestToken, guestToken);

    if (!isAdmin && !isOwner) {
      return { errCode: 403, statusCode: 403, errMessage: "Không có quyền truy cập phiên chat này." };
    }

    const messages = await db.ChatMessage.findAll({
      where: { sessionId },
      order: [["createdAt", "ASC"]],
      limit: 200,
    });

    const safeSession = typeof session.toJSON === "function" ? session.toJSON() : { ...session };
    delete safeSession.guestToken;
    return { errCode: 0, data: { session: safeSession, messages } };
  }

  async uploadAttachment(file, authContext = {}) {
    const { userId = null, sessionId = null, guestToken = null } = authContext || {};
    let authorized = Boolean(userId);

    if (!authorized && sessionId && guestToken) {
      const session = await db.ChatSession.findByPk(sessionId, {
        attributes: ["id", "status", "guestToken"],
      });
      if (
        session &&
        session.status !== "closed" &&
        this._safeTokenEqual(session.guestToken, guestToken)
      ) {
        authorized = true;
      }
    }

    if (!authorized) {
      return { errCode: 401, statusCode: 401, errMessage: "UNAUTHORIZED" };
    }

    if (!file || !file.buffer) {
      return { errCode: 1, statusCode: 400, errMessage: "ATTACHMENT_REQUIRED" };
    }
    const mimeType = String(file.mimetype || "").toLowerCase();
    if (!ALLOWED_ATTACHMENT_MIMES.has(mimeType)) {
      return { errCode: 1, statusCode: 400, errMessage: "INVALID_FILE_TYPE" };
    }
    const uploaded = await MediaService.uploadValidatedImage(file, "live-chat");
    if (uploaded.errCode !== 0) {
      return { errCode: uploaded.errCode, statusCode: 400, errMessage: "INVALID_FILE_TYPE" };
    }
    return {
      errCode: 0,
      data: {
        url: uploaded.data.imageUrl,
        publicId: uploaded.data.publicId,
        mimeType,
        fileName: stripHtmlServer(String(file.originalname || "image")).slice(0, 120),
        size: Number(file.size || file.buffer.length || 0),
      },
    };
  }

  async sendMessage({ sessionId, senderRole, senderId = null, guestToken = null, content, attachments = [], isAdmin = false }, io = null) {
    const cleanContent = stripHtmlServer(String(content || "")).trim().slice(0, 2000);
    const safeAttachments = sanitizeAttachments(attachments);
    if (!cleanContent && safeAttachments.length === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "MESSAGE_CONTENT_OR_ATTACHMENT_REQUIRED" };
    }

    const session = await db.ChatSession.findByPk(sessionId);
    if (!session) {
      return { errCode: 2, statusCode: 404, errMessage: "CHAT_SESSION_NOT_FOUND" };
    }
    if (session.status === "closed") {
      return { errCode: 3, statusCode: 400, errMessage: "CHAT_SESSION_CLOSED" };
    }

    const isOwner =
      (senderId && session.userId && String(session.userId) === String(senderId)) ||
      (guestToken && session.guestToken && session.guestToken === guestToken);

    if (!isAdmin && !isOwner) {
      return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
    }

    const msg = await db.ChatMessage.create({
      sessionId: session.id,
      senderRole: isAdmin ? "agent" : senderRole || "user",
      senderId,
      content: cleanContent || "[Hình ảnh đính kèm]",
      attachments: safeAttachments.length > 0 ? safeAttachments : null,
      isRead: false,
    });

    await session.update({ lastMessageAt: new Date() });

    if (io) {
      io.to(`chat_session_${session.id}`).emit("chat:message", msg);
    }

    return { errCode: 0, data: msg };
  }

  async closeSession(sessionId, { userId = null, guestToken = null, isAdmin = false } = {}, io = null) {
    const session = await db.ChatSession.findByPk(sessionId);
    if (!session) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
    }

    const isOwner =
      (userId && session.userId && String(session.userId) === String(userId)) ||
      (guestToken && session.guestToken && session.guestToken === guestToken);

    if (!isAdmin && !isOwner) {
      return { errCode: 403, statusCode: 403, errMessage: "Không có quyền đóng phiên chat này." };
    }

    await session.update({ status: "closed", lastMessageAt: new Date() });

    const sysMsg = await db.ChatMessage.create({
      sessionId: session.id,
      senderRole: "system",
      senderId: userId,
      content: "Phiên hỗ trợ trực tuyến đã kết thúc.",
      isRead: true,
    });

    if (io) {
      io.to(`chat_session_${session.id}`).emit("chat:closed", {
        sessionId: session.id,
        systemMessage: sysMsg,
      });
      io.to("admin_room").emit("chat:session_updated", {
        sessionId: session.id,
        status: "closed",
      });
    }

    return { errCode: 0, errMessage: "Đã đóng phiên chat.", data: session };
  }

  async deleteSession(sessionId, io = null) {
    const t = await db.sequelize.transaction();
    try {
      const session = await db.ChatSession.findByPk(sessionId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (!session) {
        await t.rollback();
        return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
      }

      await db.ChatMessage.destroy({ where: { sessionId }, transaction: t });
      await session.destroy({ transaction: t });
      await t.commit();

      if (io) {
        io.to(`chat_session_${sessionId}`).emit("chat:closed", {
          sessionId,
          deleted: true,
        });
        io.to("admin_room").emit("chat:session_deleted", { sessionId });
      }

      return { errCode: 0, errMessage: "Đã xóa phiên chat thành công." };
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }

  async bulkDeleteSessions(sessionIds = [], io = null) {
    const ids = Array.isArray(sessionIds) ? sessionIds.filter(Boolean) : [];
    if (ids.length === 0) {
      return { errCode: 1, statusCode: 400, errMessage: "Vui lòng chọn ít nhất 1 phiên chat để xóa." };
    }

    const t = await db.sequelize.transaction();
    try {
      await db.ChatMessage.destroy({ where: { sessionId: ids }, transaction: t });
      const deletedCount = await db.ChatSession.destroy({ where: { id: ids }, transaction: t });
      await t.commit();

      if (io) {
        for (const sessionId of ids) {
          io.to(`chat_session_${sessionId}`).emit("chat:closed", {
            sessionId,
            deleted: true,
          });
        }
        io.to("admin_room").emit("chat:session_deleted", { sessionIds: ids });
      }

      return {
        errCode: 0,
        errMessage: `Đã xóa ${deletedCount} phiên chat.`,
        data: { deletedCount },
      };
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }
}

module.exports = new LiveChatService();
