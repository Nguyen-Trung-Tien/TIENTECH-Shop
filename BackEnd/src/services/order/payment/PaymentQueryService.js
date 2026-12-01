const logger = require("../../../utils/logger");
const db = require("../../../models");
const { getPagination, getPagingData } = require("../../../utils/paginationHelper");

const getAllPayments = async ({
  page = 1,
  limit = 10,
  status = null,
  method = null,
  search = "",
  startDate = null,
  endDate = null,
  orderBy = "createdAt",
  order = "DESC",
}) => {
  try {
    const { offset, limit: l } = getPagination(page, limit);

    let where = {};
    if (status && status !== "all") where.status = status;
    if (method && method !== "all") where.method = method;
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[db.Sequelize.Op.gte] = new Date(startDate);
      if (endDate) {
        let end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt[db.Sequelize.Op.lte] = end;
      }
    }

    if (search) {
      const searchNumber = Number(search);
      const isSearchNumber = !isNaN(searchNumber);
      
      where[db.Sequelize.Op.or] = [
        ...(isSearchNumber ? [{ id: searchNumber }] : []),
        ...(isSearchNumber ? [{ orderId: searchNumber }] : []),
        { transactionId: { [db.Sequelize.Op.like]: `%${search}%` } },
        { "$order.orderCode$": { [db.Sequelize.Op.like]: `%${search}%` } },
        { "$user.username$": { [db.Sequelize.Op.like]: `%${search}%` } },
        { "$user.email$": { [db.Sequelize.Op.like]: `%${search}%` } },
      ];
    }

    const ALLOWED_PAYMENT_ORDER_BY = new Set([
      "id",
      "amount",
      "status",
      "method",
      "paymentDate",
      "createdAt",
      "updatedAt",
      "user.username",
      "user.email",
    ]);
    const safeOrderBy = ALLOWED_PAYMENT_ORDER_BY.has(orderBy) ? orderBy : "createdAt";
    const safeOrder = String(order || "").toUpperCase() === "ASC" ? "ASC" : "DESC";

    const orderArray = safeOrderBy.startsWith("user.")
      ? [[{ model: db.User, as: "user" }, safeOrderBy.split(".")[1], safeOrder]]
      : [[safeOrderBy, safeOrder]];

    const data = await db.Payment.findAndCountAll({
      where,
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: ["id", "orderCode", "status", "totalPrice"],
          required: false,
        },
        {
          model: db.User,
          as: "user",
          attributes: ["id", "username", "email", "phone"],
          required: false,
        },
      ],
      order: orderArray,
      limit: l,
      offset,
      distinct: true,
      subQuery: false,
    });

    const pagingData = getPagingData(data, page, l);

    const items = pagingData.items.map((paymentInstance) => {
      const p = typeof paymentInstance.toJSON === "function" ? paymentInstance.toJSON() : { ...paymentInstance };
      if (!p.transactionId) {
        p.transactionId = p.order?.orderCode
          ? `DH${p.order.orderCode.replace(/^#?ORD/i, "")}`
          : `DH${p.orderId || p.id}`;
      }
      p.refundNote = p.note || "";
      return p;
    });

    return {
      errCode: 0,
      errMessage: "OK",
      data: items,
      pagination: {
        totalItems: pagingData.totalItems,
        currentPage: pagingData.currentPage,
        totalPages: pagingData.totalPages,
        limit: l,
      },
    };
  } catch (e) {
    logger.error("Error getAllPayments:", e);
    throw e;
  }
};

const getPaymentById = async (id) => {
  try {
    const payment = await db.Payment.findByPk(id, {
      include: [
        {
          model: db.Order,
          as: "order",
          attributes: ["id", "orderCode", "status", "totalPrice"],
        },
        { model: db.User, as: "user", attributes: ["id", "username", "email", "phone"] },
      ],
    });

    if (!payment) return { errCode: 1, errMessage: "Payment not found" };

    if (!payment.transactionId) {
      payment.transactionId = payment.order?.orderCode
        ? `DH${payment.order.orderCode.replace(/^#?ORD/i, "")}`
        : `DH${payment.orderId || payment.id}`;
    }

    const paymentData = typeof payment.toJSON === "function" ? payment.toJSON() : { ...payment };
    paymentData.refundNote = payment.note || "";

    return { errCode: 0, errMessage: "OK", data: paymentData };
  } catch (e) {
    logger.error("Error getPaymentById:", e);
    throw e;
  }
};

const getPaymentSummary = async (startDate, endDate) => {
  try {
    let where = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[db.Sequelize.Op.gte] = new Date(startDate);
      if (endDate) {
        let end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt[db.Sequelize.Op.lte] = end;
      }
    }

    const rows = await db.Payment.findAll({
      where,
      attributes: [
        "status",
        "method",
        [db.Sequelize.fn("SUM", db.Sequelize.col("amount")), "totalAmount"],
        [db.Sequelize.fn("COUNT", db.Sequelize.col("id")), "txCount"],
      ],
      group: ["status", "method"],
      raw: true,
    });

    let totalRevenue = 0;
    let pendingAmount = 0;
    let refundedAmount = 0;
    let onlineCount = 0;
    let codCount = 0;
    let totalTransactions = 0;

    rows.forEach((row) => {
      const amount = Number(row.totalAmount) || 0;
      const count = Number(row.txCount) || 0;
      totalTransactions += count;

      if (row.status === "completed") totalRevenue += amount;
      else if (row.status === "pending") pendingAmount += amount;
      else if (row.status === "refunded") refundedAmount += amount;

      if (row.method === "cod") codCount += count;
      else onlineCount += count;
    });

    return {
      errCode: 0,
      errMessage: "OK",
      data: {
        totalRevenue,
        pendingAmount,
        refundedAmount,
        onlineCount,
        codCount,
        totalTransactions,
      },
    };
  } catch (e) {
    logger.error("Error getPaymentSummary:", e);
    return { errCode: 1, errMessage: "Internal server error" };
  }
};

module.exports = { getAllPayments, getPaymentById, getPaymentSummary };
