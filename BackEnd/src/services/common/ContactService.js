const logger = require("../../utils/logger");
const crypto = require("crypto");
const { Op } = require("sequelize");
const db = require("../../models");
const NotificationService = require("../notification/NotificationService");
const EmailService = require("./EmailService");
const SystemSettingService = require("../system/SystemSettingService");
const { getPagination, getPagingData } = require("../../utils/paginationHelper");

const SUBJECT_LABELS = {
  tuvansanpham: "Tư vấn sản phẩm & Góc setup",
  baohanh: "Hỗ trợ Bảo hành / Sửa chữa",
  donhang: "Kiểm tra đơn hàng",
  hoptac: "Hợp tác kinh doanh / Doanh nghiệp",
  gopy: "Góp ý dịch vụ",
  mokhoataikhoan: "Yêu cầu mở khóa tài khoản",
  kichhoattaikhoan: "Yêu cầu kích hoạt tài khoản",
};

const ACCOUNT_SUPPORT_SUBJECTS = [
  SUBJECT_LABELS.mokhoataikhoan,
  SUBJECT_LABELS.kichhoattaikhoan,
];

const VALID_STATUSES = ["open", "in_progress", "resolved", "closed"];

const escapeHtml = (str) =>
  String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const createTicket = async (payload, io = null) => {
  const {
    userId = null,
    name,
    email,
    phone = "",
    subject = "tuvansanpham",
    message,
  } = payload || {};
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const subjectLabel = SUBJECT_LABELS[subject] || subject;
  const isAccountSupport = ACCOUNT_SUPPORT_SUBJECTS.includes(subjectLabel);

  if (isAccountSupport && normalizedEmail) {
    const existingPending = await db.ContactTicket.findOne({
      where: {
        email: normalizedEmail,
        subject: { [Op.in]: ACCOUNT_SUPPORT_SUBJECTS },
        status: { [Op.in]: ["open", "in_progress"] },
      },
      attributes: ["id", "ticketCode", "status"],
      order: [["createdAt", "DESC"]],
    });

    if (existingPending) {
      return {
        errCode: 409,
        statusCode: 409,
        errorCode: "ACCOUNT_SUPPORT_ALREADY_PENDING",
        details: [
          {
            field: "email",
            issue: "ACCOUNT_SUPPORT_ALREADY_PENDING",
            ticketCode: existingPending.ticketCode,
          },
        ],
      };
    }
  }

  const ticketCode = `TK${Date.now()}${crypto.randomInt(100, 999)}`;

  let ticket;
  const t = await db.sequelize.transaction();
  try {
    ticket = await db.ContactTicket.create(
      {
        userId: userId || null,
        ticketCode,
        name,
        email,
        phone: phone || null,
        subject: subjectLabel,
        message,
        status: "open",
      },
      { transaction: t },
    );
    await t.commit();
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.createTicket] Transaction error:", err);
    return {
      errCode: -1,
      errMessage: "Không thể ghi nhận yêu cầu liên hệ lúc này.",
    };
  }

  try {
    await NotificationService.createNotification(
      {
        userId: null,
        title: `Liên hệ mới [${ticket.ticketCode}]: ${subjectLabel}`,
        message: `${name} (${email}${phone ? ` - ${phone}` : ""}): ${message}`,
        type: "system",
        link: "/admin/contacts",
        metadata: {
          source: "contact_form",
          ticketId: ticket.id,
          ticketCode: ticket.ticketCode,
          name,
          email,
          phone,
          subject: subjectLabel,
        },
      },
      null,
      io,
    );
  } catch (notifErr) {
    logger.warn(
      "[ContactService.createTicket] Notification warning:",
      notifErr?.message,
    );
  }

  setImmediate(async () => {
    try {
      const adminEmail =
        (await SystemSettingService.getSetting("ADMIN_NOTIFICATION_EMAIL", "")) ||
        (await SystemSettingService.getSetting("STORE_EMAIL", "")) ||
        process.env.EMAIL_USER ||
        "";
      if (adminEmail) {
        const safeCode = escapeHtml(ticket.ticketCode);
        const safeName = escapeHtml(name);
        const safeEmail = escapeHtml(email);
        const safePhone = escapeHtml(phone || "Không cung cấp");
        const safeSubject = escapeHtml(subjectLabel);
        const safeMessage = escapeHtml(message).replace(/\n/g, "<br/>");
        await EmailService.sendEmail(
          adminEmail,
          `[TIENTECH CONTACT #${ticket.ticketCode}] ${subjectLabel} từ ${name}`,
          `
            <div style="font-family: Arial, sans-serif; padding: 20px; background: #f8fafc;">
              <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0;">
                <h2 style="margin-top: 0; color: #0f172a;">Yêu cầu liên hệ khách hàng mới (${safeCode})</h2>
                <p><strong>Mã ticket:</strong> ${safeCode}</p>
                <p><strong>Chủ đề:</strong> ${safeSubject}</p>
                <p><strong>Khách hàng:</strong> ${safeName}</p>
                <p><strong>Email:</strong> ${safeEmail}</p>
                <p><strong>Số điện thoại:</strong> ${safePhone}</p>
                <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
                <p><strong>Nội dung:</strong></p>
                <p style="color: #334155; line-height: 1.6;">${safeMessage}</p>
              </div>
            </div>
          `,
        );
      }
    } catch (emailErr) {
      if (!String(emailErr?.message || "").includes("connection manager was closed")) {
        logger.warn("[ContactService] Admin email error:", emailErr?.message);
      }
    }
  });

  return {
    errCode: 0,
    errMessage: "Đã gửi yêu cầu liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.",
    data: {
      id: ticket.id,
      ticketCode: ticket.ticketCode,
      subject: subjectLabel,
      status: ticket.status,
    },
  };
};

const getAllTickets = async ({ page = 1, limit = 15, status, search, category } = {}) => {
  try {
    const where = {};
    if (status && VALID_STATUSES.includes(status)) {
      where.status = status;
    }
    if (category === "account_support") {
      where.subject = { [Op.in]: ACCOUNT_SUPPORT_SUBJECTS };
    }

    const trimmedSearch = typeof search === "string" ? search.trim() : "";
    if (trimmedSearch) {
      where[Op.or] = [
        { ticketCode: { [Op.like]: `%${trimmedSearch}%` } },
        { name: { [Op.like]: `%${trimmedSearch}%` } },
        { email: { [Op.like]: `%${trimmedSearch}%` } },
        { phone: { [Op.like]: `%${trimmedSearch}%` } },
        { subject: { [Op.like]: `%${trimmedSearch}%` } },
        { message: { [Op.like]: `%${trimmedSearch}%` } },
      ];
    }

    const { offset, limit: parsedLimit } = getPagination(page, limit);
    const { count, rows } = await db.ContactTicket.findAndCountAll({
      where,
      include: [
        {
          model: db.User,
          as: "replier",
          attributes: ["id", "username", "email"],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
      offset,
      limit: parsedLimit,
      distinct: true,
    });

    const countRows = await db.ContactTicket.findAll({
      attributes: [
        "status",
        [db.sequelize.fn("COUNT", db.sequelize.col("id")), "count"],
      ],
      group: ["status"],
      raw: true,
    });

    const counts = {
      all: 0,
      open: 0,
      in_progress: 0,
      resolved: 0,
      closed: 0,
    };
    for (const row of countRows || []) {
      const c = Number(row.count || 0);
      if (row.status && Object.prototype.hasOwnProperty.call(counts, row.status)) {
        counts[row.status] = c;
      }
      counts.all += c;
    }

    const pagingData = getPagingData({ count, rows }, page, parsedLimit);
    const { items, rows: _ignoredRows, ...paginationMetadata } = pagingData;

    const emails = [
      ...new Set(
        items
          .map((item) => String(item.email || "").trim().toLowerCase())
          .filter(Boolean),
      ),
    ];
    const matchedUsersByEmail = new Map();
    if (emails.length > 0) {
      const matchedUsers = await db.User.findAll({
        where: {
          email: { [Op.in]: emails },
          role: { [Op.ne]: "root" },
        },
        attributes: ["id", "username", "email", "isActive", "verificationToken", "role"],
        raw: true,
      });
      for (const u of matchedUsers) {
        matchedUsersByEmail.set(String(u.email || "").trim().toLowerCase(), {
          id: u.id,
          username: u.username,
          email: u.email,
          isActive: Boolean(u.isActive),
          pendingActivation: !u.isActive && Boolean(u.verificationToken),
          role: u.role,
        });
      }
    }

    const enrichedItems = items.map((item) => {
      const plain = typeof item.get === "function" ? item.get({ plain: true }) : item;
      const emailKey = String(plain.email || "").trim().toLowerCase();
      return {
        ...plain,
        isAccountSupport: ACCOUNT_SUPPORT_SUBJECTS.includes(plain.subject),
        matchedUser: matchedUsersByEmail.get(emailKey) || null,
      };
    });

    return {
      errCode: 0,
      errMessage: "OK",
      data: enrichedItems,
      counts,
      pagination: {
        ...paginationMetadata,
        limit: parsedLimit,
      },
    };
  } catch (error) {
    logger.error("[ContactService.getAllTickets] Error:", error);
    return {
      errCode: -1,
      errMessage: "Lỗi hệ thống khi lấy danh sách yêu cầu liên hệ.",
    };
  }
};

const updateTicket = async (id, payload = {}, adminUser = null, io = null) => {
  const t = await db.sequelize.transaction();
  let ticket;
  const updates = {};
  let targetUserId = null;
  let previousStatus = null;

  try {
    ticket = await db.ContactTicket.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!ticket) {
      await t.rollback();
      return {
        errCode: 404,
        errMessage: "Không tìm thấy yêu cầu liên hệ.",
      };
    }

    previousStatus = ticket.status;

    if (payload.status) {
      updates.status = payload.status;
    }

    if (typeof payload.adminReply === "string") {
      const trimmedReply = payload.adminReply.trim();
      updates.adminReply = trimmedReply;
      if (trimmedReply) {
        updates.repliedBy = adminUser?.id || null;
        updates.repliedAt = new Date();
        if (!payload.status && ticket.status === "open") {
          updates.status = "resolved";
        }
      }
    }

    // Auto-link registered user by email if ticket was submitted anonymously
    targetUserId = ticket.userId;
    if (!targetUserId && ticket.email) {
      try {
        const matchedUser = await db.User.findOne({
          where: { email: ticket.email },
          attributes: ["id"],
          transaction: t,
        });
        if (matchedUser) {
          targetUserId = matchedUser.id;
          updates.userId = matchedUser.id;
        }
      } catch (_userMatchErr) {
        // Safe fallback
      }
    }

    await ticket.update(updates, { transaction: t });
    await t.commit();
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.updateTicket] Transaction error:", err);
    return {
      errCode: -1,
      errMessage: "Không thể cập nhật yêu cầu liên hệ.",
    };
  }

  // Dispatch real-time in-app notification to the member
  if (targetUserId) {
    try {
      if (updates.adminReply) {
        const replySnippet =
          updates.adminReply.length > 120
            ? `${updates.adminReply.slice(0, 120)}...`
            : updates.adminReply;
        await NotificationService.createNotification(
          {
            userId: targetUserId,
            title: `Phản hồi yêu cầu hỗ trợ #${ticket.ticketCode}`,
            message: `Quản trị viên đã phản hồi yêu cầu "${ticket.subject}": ${replySnippet}`,
            type: "system",
            link: `/support-tickets?ticketId=${ticket.id}`,
            metadata: {
              source: "contact_ticket_reply",
              ticketId: ticket.id,
              ticketCode: ticket.ticketCode,
              status: ticket.status,
            },
          },
          null,
          io,
        );
      } else if (updates.status && updates.status !== previousStatus) {
        let notifTitle = `Cập nhật yêu cầu hỗ trợ #${ticket.ticketCode}`;
        let notifMsg = `Yêu cầu hỗ trợ "${ticket.subject}" của bạn đã được cập nhật trạng thái.`;
        if (updates.status === "in_progress") {
          notifTitle = `Tiếp nhận yêu cầu #${ticket.ticketCode}`;
          notifMsg = `Yêu cầu hỗ trợ "${ticket.subject}" của bạn đã được tiếp nhận và chuyển sang trạng thái Đang xử lý.`;
        } else if (updates.status === "closed") {
          notifTitle = `Đóng yêu cầu hỗ trợ #${ticket.ticketCode}`;
          notifMsg = `Yêu cầu hỗ trợ "${ticket.subject}" của bạn đã được chuyển sang trạng thái Đã đóng.`;
        } else if (updates.status === "resolved") {
          notifTitle = `Yêu cầu hỗ trợ #${ticket.ticketCode} đã giải quyết`;
          notifMsg = `Yêu cầu hỗ trợ "${ticket.subject}" của bạn đã được chuyển sang trạng thái Đã giải quyết.`;
        }

        await NotificationService.createNotification(
          {
            userId: targetUserId,
            title: notifTitle,
            message: notifMsg,
            type: "system",
            link: `/support-tickets?ticketId=${ticket.id}`,
            metadata: {
              source: "contact_ticket_status",
              ticketId: ticket.id,
              ticketCode: ticket.ticketCode,
              status: ticket.status,
            },
          },
          null,
          io,
        );
      }

      if (io) {
        io.to(`user_${targetUserId}`).emit("support_ticket_updated", {
          ticketId: ticket.id,
          ticketCode: ticket.ticketCode,
          status: ticket.status,
          adminReply: ticket.adminReply,
          updatedAt: ticket.updatedAt,
        });
      }
    } catch (notifErr) {
      logger.warn(
        "[ContactService.updateTicket] Member notification warning:",
        notifErr?.message,
      );
    }
  }

  let emailSent = false;
  if (payload.sendEmailReply === true && updates.adminReply && ticket.email) {
    try {
      const safeName = escapeHtml(ticket.name);
      const safeCode = escapeHtml(ticket.ticketCode);
      const safeSubject = escapeHtml(ticket.subject);
      const safeOriginalMessage = escapeHtml(ticket.message).replace(/\n/g, "<br/>");
      const safeReply = escapeHtml(updates.adminReply).replace(/\n/g, "<br/>");
      const sent = await EmailService.sendEmail(
        ticket.email,
        `[TIENTECH SUPPORT #${ticket.ticketCode}] Phản hồi: ${ticket.subject}`,
        `
          <div style="font-family: Arial, sans-serif; padding: 20px; background: #f8fafc;">
            <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0;">
              <h2 style="margin-top: 0; color: #0f172a;">Phản hồi yêu cầu hỗ trợ #${safeCode}</h2>
              <p>Xin chào <strong>${safeName}</strong>,</p>
              <p>Đội ngũ hỗ trợ TIENTECH xin phản hồi yêu cầu của bạn về chủ đề <strong>${safeSubject}</strong>:</p>
              <div style="background: #eff6ff; border-left: 4px solid #2563eb; padding: 14px 16px; border-radius: 8px; color: #1e293b; line-height: 1.6; margin: 16px 0;">
                ${safeReply}
              </div>
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
              <p style="font-size: 12px; color: #64748b; margin-bottom: 6px;"><strong>Nội dung bạn đã gửi:</strong></p>
              <p style="font-size: 13px; color: #475569; line-height: 1.5;">${safeOriginalMessage}</p>
            </div>
          </div>
        `,
      );
      emailSent = Boolean(sent !== false);
    } catch (emailErr) {
      logger.warn(
        "[ContactService.updateTicket] Reply email warning:",
        emailErr?.message,
      );
      emailSent = false;
    }
  }

  return {
    errCode: 0,
    errMessage: "Cập nhật yêu cầu liên hệ thành công!",
    data: ticket,
    emailSent,
  };
};

const getUserTickets = async (userId, { page = 1, limit = 10, status, search } = {}) => {
  try {
    if (!userId) {
      return {
        errCode: 400,
        errMessage: "Thiếu thông tin người dùng.",
      };
    }

    const { offset, limit: parsedLimit } = getPagination(page, limit);
    const whereClause = { userId };
    if (status && status !== "all") {
      whereClause.status = status;
    }
    if (search && search.trim()) {
      const q = `%${search.trim()}%`;
      whereClause[Op.or] = [
        { ticketCode: { [Op.like]: q } },
        { subject: { [Op.like]: q } },
        { message: { [Op.like]: q } },
      ];
    }

    const { count, rows } = await db.ContactTicket.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: db.User,
          as: "replier",
          attributes: ["id", "username", "email"],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
      offset,
      limit: parsedLimit,
      distinct: true,
    });

    const pagingData = getPagingData({ count, rows }, page, parsedLimit);
    const { items, rows: _ignoredRows, ...paginationMetadata } = pagingData;

    return {
      errCode: 0,
      errMessage: "OK",
      data: items,
      pagination: {
        ...paginationMetadata,
        limit: parsedLimit,
      },
    };
  } catch (error) {
    logger.error("[ContactService.getUserTickets] Error:", error);
    return {
      errCode: -1,
      errMessage: "Lỗi hệ thống khi tải danh sách yêu cầu của bạn.",
    };
  }
};

const deleteTicket = async (id) => {
  const t = await db.sequelize.transaction();
  try {
    const ticket = await db.ContactTicket.findByPk(id, { transaction: t });
    if (!ticket) {
      await t.rollback();
      return {
        errCode: 404,
        errMessage: "Không tìm thấy yêu cầu liên hệ cần xóa.",
      };
    }

    await ticket.destroy({ transaction: t });
    await t.commit();

    return {
      errCode: 0,
      errMessage: "Đã xóa yêu cầu liên hệ thành công!",
    };
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.deleteTicket] Transaction error:", err);
    return {
      errCode: -1,
      errMessage: "Không thể xóa yêu cầu liên hệ lúc này.",
    };
  }
};

const bulkDeleteTickets = async (ids = []) => {
  if (!Array.isArray(ids) || ids.length === 0) {
    return {
      errCode: 400,
      errMessage: "Vui lòng chọn ít nhất một yêu cầu để xóa.",
    };
  }

  const t = await db.sequelize.transaction();
  try {
    const deletedCount = await db.ContactTicket.destroy({
      where: {
        id: {
          [Op.in]: ids,
        },
      },
      transaction: t,
    });
    await t.commit();

    return {
      errCode: 0,
      errMessage: `Đã xóa thành công ${deletedCount} yêu cầu liên hệ!`,
      deletedCount,
      data: { deletedCount },
    };
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.bulkDeleteTickets] Transaction error:", err);
    return {
      errCode: -1,
      errMessage: "Không thể xóa các yêu cầu liên hệ lúc này.",
    };
  }
};

const updateUserTicket = async (userId, id, { subject, message, phone }) => {
  try {
    const ticket = await db.ContactTicket.findOne({
      where: { id, userId },
    });

    if (!ticket) {
      return {
        errCode: 404,
        errMessage: "Không tìm thấy yêu cầu hỗ trợ hoặc bạn không có quyền chỉnh sửa.",
      };
    }

    if (ticket.status !== "open") {
      return {
        errCode: 400,
        errMessage: "Yêu cầu đã được tiếp nhận hoặc phản hồi, không thể chỉnh sửa.",
      };
    }

    if (subject !== undefined) ticket.subject = subject;
    if (message !== undefined) ticket.message = message;
    if (phone !== undefined) ticket.phone = phone;

    await ticket.save();

    return {
      errCode: 0,
      errMessage: "Cập nhật yêu cầu hỗ trợ thành công!",
      data: ticket,
    };
  } catch (error) {
    logger.error("[ContactService.updateUserTicket] Error:", error);
    return {
      errCode: -1,
      errMessage: "Lỗi hệ thống khi cập nhật yêu cầu hỗ trợ.",
    };
  }
};

const deleteUserTicket = async (userId, id) => {
  const t = await db.sequelize.transaction();
  try {
    const ticket = await db.ContactTicket.findOne({
      where: { id, userId },
      transaction: t,
    });

    if (!ticket) {
      await t.rollback();
      return {
        errCode: 404,
        errMessage: "Không tìm thấy yêu cầu hỗ trợ hoặc bạn không có quyền xóa.",
      };
    }

    if (ticket.status !== "open") {
      await t.rollback();
      return {
        errCode: 400,
        errMessage: "Chỉ có thể hủy hoặc xóa yêu cầu đang ở trạng thái Chờ xử lý.",
      };
    }

    await ticket.destroy({ transaction: t });
    await t.commit();

    return {
      errCode: 0,
      errMessage: "Đã hủy yêu cầu hỗ trợ thành công!",
    };
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.deleteUserTicket] Transaction error:", err);
    return {
      errCode: -1,
      errMessage: "Không thể hủy yêu cầu hỗ trợ lúc này.",
    };
  }
};

const resolveAccountTicket = async (
  id,
  adminUser = null,
  { action = "unlock", adminReply = "" } = {},
  io = null,
) => {
  const { deleteCache } = require("../../config/redis");
  const {
    getUserStatusKey,
    getUserProfileKey,
    getLoginFailKey,
  } = require("../user/AuthHelper");

  const t = await db.sequelize.transaction();
  let ticket;
  let targetUser;
  const trimmedReply =
    typeof adminReply === "string" && adminReply.trim()
      ? adminReply.trim()
      : action === "activate"
        ? "Tài khoản của bạn đã được quản trị viên kích hoạt thành công. Bạn có thể đăng nhập ngay bây giờ."
        : "Tài khoản của bạn đã được quản trị viên mở khóa thành công. Bạn có thể đăng nhập ngay bây giờ.";

  try {
    ticket = await db.ContactTicket.findByPk(id, { transaction: t });
    if (!ticket) {
      await t.rollback();
      return {
        errCode: 404,
        statusCode: 404,
        errorCode: "NOT_FOUND",
        details: [{ field: "id", issue: "NOT_FOUND" }],
      };
    }

    if (["resolved", "closed"].includes(ticket.status)) {
      await t.rollback();
      return {
        errCode: 409,
        statusCode: 409,
        errorCode: "TICKET_ALREADY_RESOLVED",
        details: [{ field: "status", issue: "ALREADY_RESOLVED" }],
      };
    }

    targetUser = await db.User.findOne({
      where: {
        email: ticket.email,
        role: { [Op.ne]: "root" },
      },
      transaction: t,
    });

    if (!targetUser) {
      await t.rollback();
      return {
        errCode: 404,
        statusCode: 404,
        errorCode: "USER_NOT_FOUND",
        details: [{ field: "email", issue: "USER_NOT_FOUND" }],
      };
    }

    if (targetUser.role === "admin" && adminUser?.role !== "root") {
      await t.rollback();
      return {
        errCode: 403,
        statusCode: 403,
        errorCode: "FORBIDDEN_ROLE",
        details: [{ field: "role", issue: "ROOT_REQUIRED" }],
      };
    }

    const previousState = {
      isActive: targetUser.isActive,
      role: targetUser.role,
    };

    await targetUser.update(
      {
        isActive: true,
        verificationToken: null,
        verificationTokenExpiresAt: null,
      },
      { transaction: t },
    );

    await ticket.update(
      {
        status: "resolved",
        adminReply: trimmedReply,
        repliedBy: adminUser?.id || null,
        repliedAt: new Date(),
      },
      { transaction: t },
    );

    if (db.AuditLog && adminUser?.id) {
      await db.AuditLog.create(
        {
          adminId: adminUser.id,
          targetUserId: targetUser.id,
          action: action === "activate" ? "TICKET_ACTIVATE_ACCOUNT" : "TICKET_UNLOCK_ACCOUNT",
          previousState,
          newState: { isActive: true, role: targetUser.role, ticketId: ticket.id },
          reason: trimmedReply.slice(0, 255),
          status: "success",
        },
        { transaction: t },
      );
    }

    await t.commit();
  } catch (err) {
    await t.rollback();
    logger.error("[ContactService.resolveAccountTicket] Transaction error:", err);
    return {
      errCode: -1,
      statusCode: 500,
      errorCode: "INTERNAL_SERVER_ERROR",
    };
  }

  try {
    await Promise.all([
      deleteCache(getUserStatusKey(targetUser.id)),
      deleteCache(getUserProfileKey(targetUser.id)),
      deleteCache(getLoginFailKey(targetUser.email)),
    ]);
  } catch (cacheErr) {
    logger.warn("[ContactService.resolveAccountTicket] Cache clear warning:", cacheErr?.message);
  }

  try {
    await NotificationService.createNotification(
      {
        userId: targetUser.id,
        title:
          action === "activate"
            ? `Tài khoản đã được kích hoạt (#${ticket.ticketCode})`
            : `Tài khoản đã được mở khóa (#${ticket.ticketCode})`,
        message: trimmedReply,
        type: "system",
        link: "/login",
        metadata: {
          source: "account_ticket_resolved",
          ticketId: ticket.id,
          ticketCode: ticket.ticketCode,
          action,
        },
      },
      null,
      io,
    );
  } catch (notifErr) {
    logger.warn("[ContactService.resolveAccountTicket] Notification warning:", notifErr?.message);
  }

  let emailSent = false;
  if (ticket.email) {
    try {
      const safeName = escapeHtml(ticket.name || targetUser.username);
      const safeCode = escapeHtml(ticket.ticketCode);
      const safeReply = escapeHtml(trimmedReply).replace(/\n/g, "<br/>");
      const actionTitle =
        action === "activate" ? "Tài khoản đã được kích hoạt" : "Tài khoản đã được mở khóa";
      const html = `
          <div style="font-family: Arial, sans-serif; padding: 20px; background: #f8fafc;">
            <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0;">
              <h2 style="margin-top: 0; color: #0f172a;">${actionTitle} (#${safeCode})</h2>
              <p>Xin chào <strong>${safeName}</strong>,</p>
              <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 14px 16px; border-radius: 8px; color: #065f46; line-height: 1.6; margin: 16px 0;">
                ${safeReply}
              </div>
              <p style="font-size: 13px; color: #475569;">Bạn có thể đăng nhập lại vào hệ thống TIENTECH Shop ngay bây giờ.</p>
            </div>
          </div>
        `;
      if (typeof EmailService.sendEmailAsync === "function") {
        EmailService.sendEmailAsync(
          EmailService.sendEmail,
          ticket.email,
          `[TIENTECH SUPPORT #${ticket.ticketCode}] ${actionTitle}`,
          html,
        );
        emailSent = true;
      } else {
        await EmailService.sendEmail(
          ticket.email,
          `[TIENTECH SUPPORT #${ticket.ticketCode}] ${actionTitle}`,
          html,
        );
        emailSent = true;
      }
    } catch (emailErr) {
      logger.warn("[ContactService.resolveAccountTicket] Email warning:", emailErr?.message);
    }
  }

  return {
    errCode: 0,
    data: {
      ticket,
      user: {
        id: targetUser.id,
        username: targetUser.username,
        email: targetUser.email,
        isActive: true,
      },
      emailSent,
    },
  };
};

const getAccountSupportStatus = async (email) => {
  try {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    if (!normalizedEmail) {
      return { errCode: 0, data: { pending: false } };
    }
    const existing = await db.ContactTicket.findOne({
      where: {
        email: normalizedEmail,
        subject: { [Op.in]: ACCOUNT_SUPPORT_SUBJECTS },
        status: { [Op.in]: ["open", "in_progress"] },
      },
      attributes: ["ticketCode", "status", "subject", "createdAt"],
      order: [["createdAt", "DESC"]],
    });

    if (!existing) {
      return { errCode: 0, data: { pending: false } };
    }

    return {
      errCode: 0,
      data: {
        pending: true,
        ticketCode: existing.ticketCode,
        status: existing.status,
        subject: existing.subject,
        createdAt: existing.createdAt,
      },
    };
  } catch (err) {
    logger.warn("[ContactService.getAccountSupportStatus] Warning:", err?.message);
    return { errCode: 0, data: { pending: false } };
  }
};

module.exports = {
  SUBJECT_LABELS,
  ACCOUNT_SUPPORT_SUBJECTS,
  createTicket,
  getAccountSupportStatus,
  getAllTickets,
  updateTicket,
  resolveAccountTicket,
  getUserTickets,
  updateUserTicket,
  deleteUserTicket,
  deleteTicket,
  bulkDeleteTickets,
};
