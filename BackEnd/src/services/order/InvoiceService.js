const db = require("../../models");

const requestInvoice = async (userId, payload) => {
  const order = await db.Order.findByPk(payload.orderId);
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };
  if (String(order.userId) !== String(userId)) {
    return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
  }

  const existing = await db.OrderInvoice.findOne({ where: { orderId: order.id } });
  if (existing) {
    await existing.update({
      companyName: payload.companyName,
      taxCode: payload.taxCode,
      companyAddress: payload.companyAddress,
      invoiceEmail: payload.invoiceEmail,
      status: "requested",
    });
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
  return { errCode: 0, statusCode: 201, data: created };
};

const getInvoiceByOrder = async (orderId, currentUser) => {
  const order = await db.Order.findByPk(orderId, { attributes: ["id", "userId"] });
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };
  const isAdmin = currentUser && ["admin", "root"].includes(currentUser.role);
  if (!isAdmin && String(order.userId) !== String(currentUser?.id)) {
    return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
  }
  const invoice = await db.OrderInvoice.findOne({ where: { orderId: order.id } });
  return { errCode: 0, data: invoice || null };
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

const updateInvoiceStatus = async (id, { status, invoiceUrl, rejectReason }) => {
  const invoice = await db.OrderInvoice.findByPk(id);
  if (!invoice) return { errCode: 1, statusCode: 404, errMessage: "INVOICE_NOT_FOUND" };

  await invoice.update({
    status,
    invoiceUrl: status === "issued" ? invoiceUrl || invoice.invoiceUrl : invoice.invoiceUrl,
    rejectReason: status === "rejected" ? rejectReason || null : null,
    issuedAt: status === "issued" ? new Date() : invoice.issuedAt,
  });

  return { errCode: 0, data: invoice };
};

module.exports = {
  requestInvoice,
  getInvoiceByOrder,
  listAdminInvoices,
  updateInvoiceStatus,
};
