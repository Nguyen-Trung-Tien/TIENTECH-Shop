const logger = require("../../utils/logger");
const crypto = require("crypto");
const db = require("../../models");
const { stripHtmlServer } = require("../../utils/htmlSanitizer");
const { getPagination, getPagingData } = require("../../utils/paginationHelper");
const NotificationService = require("../notification/NotificationService");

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

  async getMessages(sessionId, { userId = null, guestToken = null, isAdmin = false } = {}) {
    const session = await db.ChatSession.findByPk(sessionId);
    if (!session) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
    }

    const isOwner =
      (userId && session.userId && String(session.userId) === String(userId)) ||
      (guestToken && session.guestToken && session.guestToken === guestToken);

    if (!isAdmin && !isOwner) {
      return { errCode: 403, statusCode: 403, errMessage: "Không có quyền truy cập phiên chat này." };
    }

    const messages = await db.ChatMessage.findAll({
      where: { sessionId },
      order: [["createdAt", "ASC"]],
      limit: 200,
    });

    return { errCode: 0, data: { session, messages } };
  }

  async sendMessage({ sessionId, senderRole, senderId = null, guestToken = null, content, isAdmin = false }, io = null) {
    const cleanContent = stripHtmlServer(String(content || "")).trim();
    if (!cleanContent) {
      return { errCode: 1, statusCode: 400, errMessage: "Nội dung tin nhắn không được để trống." };
    }

    const session = await db.ChatSession.findByPk(sessionId);
    if (!session) {
      return { errCode: 2, statusCode: 404, errMessage: "Không tìm thấy phiên chat." };
    }
    if (session.status === "closed") {
      return { errCode: 3, statusCode: 400, errMessage: "Phiên chat đã kết thúc." };
    }

    const isOwner =
      (senderId && session.userId && String(session.userId) === String(senderId)) ||
      (guestToken && session.guestToken && session.guestToken === guestToken);

    if (!isAdmin && !isOwner) {
      return { errCode: 403, statusCode: 403, errMessage: "Không có quyền gửi tin nhắn vào phiên này." };
    }

    const msg = await db.ChatMessage.create({
      sessionId: session.id,
      senderRole: isAdmin ? "agent" : senderRole || "user",
      senderId,
      content: cleanContent,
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
