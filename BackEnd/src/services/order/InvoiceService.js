const db = require("../../models");
const { hasPermission, PERMISSIONS } = require("../../config/rbac");
const NotificationService = require("../notification/NotificationService");

const requestInvoice = async (userId, payload, io = null) => {
  const order = await db.Order.findByPk(payload.orderId);
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };
  if (String(order.userId) !== String(userId)) {
    return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
  }

  const existing = await db.OrderInvoice.findOne({ where: { orderId: order.id } });
  if (existing) {
    if (existing.status === "issued") {
      return { errCode: 1, statusCode: 409, errMessage: "INVOICE_ALREADY_ISSUED" };
    }
    await existing.update({
      companyName: payload.companyName,
      taxCode: payload.taxCode,
      companyAddress: payload.companyAddress,
      invoiceEmail: payload.invoiceEmail,
      status: "requested",
      rejectReason: null,
    });
    NotificationService.createNotification(
      {
        userId: null,
        title: "Yêu cầu xuất hóa đơn VAT cập nhật",
        message: `Đơn #${order.orderCode || order.id} vừa cập nhật yêu cầu hóa đơn (${payload.companyName} - MST ${payload.taxCode}).`,
        type: "order",
        link: "/admin/invoices",
        metadata: { orderId: order.id, invoiceId: existing.id },
      },
      null,
      io,
    ).catch(() => {});
    return { errCode: 0, data: existing };
  }

  const created = await db.OrderInvoice.create({
    orderId: order.id,
    companyName: payload.companyName,
    taxCode: payload.taxCode,
    companyAddress: payload.companyAddress,
    invoiceEmail: payload.invoiceEmail,
    status: "requested",
  });
  NotificationService.createNotification(
    {
      userId: null,
      title: "Yêu cầu xuất hóa đơn VAT mới",
      message: `Khách hàng yêu cầu hóa đơn cho đơn #${order.orderCode || order.id} (${payload.companyName} - MST ${payload.taxCode}).`,
      type: "order",
      link: "/admin/invoices",
      metadata: { orderId: order.id, invoiceId: created.id },
    },
    null,
    io,
  ).catch(() => {});
  return { errCode: 0, statusCode: 201, data: created };
};

const getInvoiceByOrder = async (orderId, currentUser) => {
  const order = await db.Order.findByPk(orderId, { attributes: ["id", "userId"] });
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };
  const isAllowed = currentUser && hasPermission(currentUser.role, PERMISSIONS.INVOICES_READ);
  if (!isAllowed && String(order.userId) !== String(currentUser?.id)) {
    return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
  }
  const invoice = await db.OrderInvoice.findOne({ where: { orderId: order.id } });
  return { errCode: 0, data: invoice || null };
};

const listMyInvoices = async (userId, { page = 1, limit = 10, status } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const invoiceWhere = {};
  if (status && status !== "all" && ["requested", "issued", "rejected"].includes(status)) {
    invoiceWhere.status = status;
  }

  const orderInclude = {
    model: db.Order,
    as: "order",
    attributes: ["id", "orderCode", "totalPrice", "status", "createdAt", "userId"],
    where: { userId },
    required: true,
  };

  const [{ rows, count }, allForCounts] = await Promise.all([
    db.OrderInvoice.findAndCountAll({
      where: invoiceWhere,
      include: [orderInclude],
      order: [["updatedAt", "DESC"], ["createdAt", "DESC"]],
      offset: (safePage - 1) * safeLimit,
      limit: safeLimit,
    }),
    db.OrderInvoice.findAll({
      attributes: ["status"],
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: [],
          where: { userId },
          required: true,
        },
      ],
      raw: true,
    }),
  ]);

  const counts = { all: allForCounts.length, requested: 0, issued: 0, rejected: 0 };
  for (const row of allForCounts) {
    if (row.status === "requested") counts.requested += 1;
    else if (row.status === "issued") counts.issued += 1;
    else if (row.status === "rejected") counts.rejected += 1;
  }

  return {
    errCode: 0,
    data: {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.max(1, Math.ceil(count / safeLimit)),
      },
      counts,
    },
  };
};

const listAdminInvoices = async ({ page = 1, limit = 20, status } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const where = {};
  if (status && status !== "all") where.status = status;

  const { rows, count } = await db.OrderInvoice.findAndCountAll({
    where,
    include: [
      {
        model: db.Order,
        as: "order",
        attributes: ["id", "orderCode", "totalPrice", "status", "createdAt"],
      },
    ],
    order: [["createdAt", "DESC"]],
    offset: (safePage - 1) * safeLimit,
    limit: safeLimit,
  });

  return {
    errCode: 0,
    data: {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.ceil(count / safeLimit),
      },
    },
  };
};

const ALLOWED_INVOICE_TRANSITIONS = {
  requested: new Set(["issued", "rejected"]),
  rejected: new Set(["requested", "issued", "rejected"]),
  issued: new Set(["issued"]),
};

const updateInvoiceStatus = async (id, { status, invoiceUrl, rejectReason }, io = null) => {
  const invoice = await db.OrderInvoice.findByPk(id);
  if (!invoice) {
    return { errCode: 1, statusCode: 404, code: "RESOURCE_NOT_FOUND", errMessage: "INVOICE_NOT_FOUND" };
  }

  const currentStatus = invoice.status || "requested";
  const allowedNext = ALLOWED_INVOICE_TRANSITIONS[currentStatus];
  if (!allowedNext || !allowedNext.has(status)) {
    return {
      errCode: 1,
      statusCode: 409,
      code: "INVALID_INVOICE_STATUS_TRANSITION",
      errMessage: "INVALID_INVOICE_STATUS_TRANSITION",
    };
  }

  const nextUrl = status === "issued" ? (invoiceUrl || invoice.invoiceUrl || "").trim() : invoice.invoiceUrl;
  if (status === "issued" && !nextUrl) {
    return { errCode: 1, statusCode: 400, code: "INVOICE_URL_REQUIRED", errMessage: "INVOICE_URL_REQUIRED" };
  }

  const statusChanged = status !== currentStatus;

  await invoice.update({
    status,
    invoiceUrl: nextUrl || null,
    rejectReason: status === "rejected" ? rejectReason || null : null,
    issuedAt: status === "issued" ? invoice.issuedAt || new Date() : invoice.issuedAt,
  });

  if (statusChanged && (status === "issued" || status === "rejected")) {
    const order = await db.Order.findByPk(invoice.orderId, {
      attributes: ["id", "userId", "orderCode"],
    }).catch(() => null);
    if (order?.userId) {
      NotificationService.createNotification(
        {
          userId: order.userId,
          title:
            status === "issued"
              ? "Hóa đơn VAT đã được phát hành"
              : "Yêu cầu hóa đơn VAT bị từ chối",
          message:
            status === "issued"
              ? `Hóa đơn điện tử cho đơn #${order.orderCode || order.id} đã sẵn sàng để tải về.`
              : `Yêu cầu hóa đơn cho đơn #${order.orderCode || order.id} bị từ chối${rejectReason ? `: ${rejectReason}` : "."}`,
          type: "order",
          link: `/orders-detail/${order.id}`,
          metadata: { orderId: order.id, invoiceId: invoice.id, status },
        },
        null,
        io,
      ).catch(() => {});
    }
  }

  return { errCode: 0, data: invoice };
};

const deleteInvoice = async (id, adminId) => {
  const invoice = await db.OrderInvoice.findByPk(id);
  if (!invoice) {
    return { errCode: 1, statusCode: 404, errMessage: "INVOICE_NOT_FOUND" };
  }
  if (invoice.status === "issued") {
    return { errCode: 1, statusCode: 409, errMessage: "INVOICE_ALREADY_ISSUED" };
  }
  const snapshot = {
    id: invoice.id,
    orderId: invoice.orderId,
    companyName: invoice.companyName,
    taxCode: invoice.taxCode,
    status: invoice.status,
  };
  await invoice.destroy();
  if (db.AuditLog) {
    await db.AuditLog.create({
      adminId: adminId || null,
      targetUserId: null,
      action: "INVOICE_DELETE",
      previousState: snapshot,
      newState: null,
      status: "SUCCESS",
    }).catch(() => {});
  }
  return { errCode: 0, data: { id: snapshot.id } };
};

module.exports = {
  requestInvoice,
  getInvoiceByOrder,
  listMyInvoices,
  listAdminInvoices,
  updateInvoiceStatus,
  deleteInvoice,
};
