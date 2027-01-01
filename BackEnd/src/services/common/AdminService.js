const logger = require("../../utils/logger");
const db = require("../../models");
const { Op } = require("sequelize");
const ExcelJS = require("exceljs");
const { getCache, setCache } = require("../../config/redis");
const EmbeddingSyncService = require("../ai/EmbeddingSyncService");
const VectorIndexService = require("../ai/VectorIndexService");

/**
 * Tính toán phần trăm thay đổi
 * @param {number} current Giá trị hiện tại
 * @param {number} previous Giá trị kỳ trước
 * @returns {number} Phần trăm thay đổi
 */
const calculateChange = (current, previous) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

const ALLOWED_DASHBOARD_PERIODS = new Set([
  "today",
  "7d",
  "30d",
  "week",
  "month",
  "year",
  "all",
]);

const VALID_REVENUE_WHERE = {
  status: { [Op.ne]: "cancelled" },
  paymentStatus: { [Op.notIn]: ["refunded", "refund_pending"] },
  [Op.or]: [
    { paymentStatus: "paid" },
    { status: { [Op.in]: ["delivered", "completed"] } },
  ],
};

const sanitizeExcelCell = (value) => {
  if (value === null || value === undefined) return "";
  const str = String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
};

const getDashboardData = async (rawPeriod) => {
  const period = ALLOWED_DASHBOARD_PERIODS.has(rawPeriod) ? rawPeriod : "all";
  const cacheKey = `dashboard_${period}`;
  const cachedData = await getCache(cacheKey);
  if (cachedData) return cachedData;

  try {
    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const startOfThisWeek = new Date(now);
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startOfThisWeek.setDate(now.getDate() + diffToMonday);
    startOfThisWeek.setHours(0, 0, 0, 0);

    const startOf7DaysAgo = new Date(startOfToday);
    startOf7DaysAgo.setDate(startOf7DaysAgo.getDate() - 6);

    const startOf30DaysAgo = new Date(startOfToday);
    startOf30DaysAgo.setDate(startOf30DaysAgo.getDate() - 29);

    const startOfThisYear = new Date(now.getFullYear(), 0, 1);

    let startDate;
    if (period === "today") startDate = startOfToday;
    else if (period === "7d") startDate = startOf7DaysAgo;
    else if (period === "30d") startDate = startOf30DaysAgo;
    else if (period === "week") startDate = startOfThisWeek;
    else if (period === "year") startDate = startOfThisYear;
    else if (period === "month") startDate = startOfThisMonth;
    else startDate = new Date(0); // All time

    // Parallelized DB metrics execution for high performance
    const [
      totalProducts,
      productsThisMonth,
      productsLastMonth,
      todayOrders,
      yesterdayOrders,
      totalOrders,
      totalRevenueResultAllTime,
      revenueThisPeriodResult,
      totalUsersAllTime,
      newUsers,
      usersThisMonth,
      usersLastMonth,
      revenueThisMonthResult,
      revenueLastMonthResult,
    ] = await Promise.all([
      // 1. Sản phẩm: Tổng số và tăng trưởng
      db.Product.count(),
      db.Product.count({ where: { createdAt: { [Op.gte]: startOfThisMonth } } }),
      db.Product.count({
        where: { createdAt: { [Op.gte]: startOfLastMonth, [Op.lt]: startOfThisMonth } },
      }),
      // 2. Đơn hàng: Hôm nay và hôm qua
      db.Order.count({ where: { createdAt: { [Op.gte]: startOfToday } } }),
      db.Order.count({
        where: { createdAt: { [Op.gte]: startOfYesterday, [Op.lt]: startOfToday } },
      }),
      // Summary for current period
      db.Order.count({ where: { createdAt: { [Op.gte]: startDate } } }),
      // 3. Doanh thu (loại trừ đơn hủy & đơn đã/đang hoàn tiền, bao gồm completed)
      db.Order.sum("totalPrice", {
        where: VALID_REVENUE_WHERE,
      }),
      db.Order.sum("totalPrice", {
        where: {
          ...VALID_REVENUE_WHERE,
          createdAt: { [Op.gte]: startDate },
        },
      }),
      // 4. Người dùng
      db.User.count({ where: { role: "customer" } }),
      db.User.count({
        where: { role: "customer", createdAt: { [Op.gte]: startDate } },
      }),
      db.User.count({
        where: { role: "customer", createdAt: { [Op.gte]: startOfThisMonth } },
      }),
      db.User.count({
        where: {
          role: "customer",
          createdAt: { [Op.gte]: startOfLastMonth, [Op.lt]: startOfThisMonth },
        },
      }),
      // Doanh thu tháng này vs tháng trước
      db.Order.sum("totalPrice", {
        where: {
          ...VALID_REVENUE_WHERE,
          createdAt: { [Op.gte]: startOfThisMonth },
        },
      }),
      db.Order.sum("totalPrice", {
        where: {
          ...VALID_REVENUE_WHERE,
          createdAt: { [Op.gte]: startOfLastMonth, [Op.lt]: startOfThisMonth },
        },
      }),
    ]);

    const totalRevenueAllTime = totalRevenueResultAllTime || 0;
    const totalRevenuePeriod = revenueThisPeriodResult || 0;
    const revenueThisMonth = revenueThisMonthResult || 0;
    const revenueLastMonth = revenueLastMonthResult || 0;

    const totalProfit = Math.round(totalRevenuePeriod * 0.2);

    const change = {
      products: calculateChange(productsThisMonth, productsLastMonth),
      orders: calculateChange(todayOrders, yesterdayOrders),
      revenue: calculateChange(revenueThisMonth, revenueLastMonth),
      profit: calculateChange(revenueThisMonth, revenueLastMonth),
      users: calculateChange(usersThisMonth, usersLastMonth),
    };

    // 5. Thống kê doanh thu theo chu kỳ (Tuần, Tháng, Năm) bằng SQL Aggregation
    const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 29);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const [dailyOrders, monthlyOrders] = await Promise.all([
      db.Order.findAll({
        where: {
          ...VALID_REVENUE_WHERE,
          createdAt: { [Op.gte]: thirtyDaysAgo },
        },
        attributes: [
          [db.sequelize.fn("DATE", db.sequelize.col("createdAt")), "dateKey"],
          [db.sequelize.fn("SUM", db.sequelize.col("totalPrice")), "totalRevenue"],
        ],
        group: [db.sequelize.fn("DATE", db.sequelize.col("createdAt"))],
        raw: true,
      }),
      db.Order.findAll({
        where: {
          ...VALID_REVENUE_WHERE,
          createdAt: { [Op.gte]: twelveMonthsAgo },
        },
        attributes: [
          [
            db.sequelize.fn("DATE_FORMAT", db.sequelize.col("createdAt"), "%Y-%m"),
            "monthKey",
          ],
          [
            db.sequelize.fn("SUM", db.sequelize.col("totalPrice")),
            "totalRevenue",
          ],
        ],
        group: [
          db.sequelize.fn("DATE_FORMAT", db.sequelize.col("createdAt"), "%Y-%m"),
        ],
        raw: true,
      }),
    ]);

    const dailyMap = new Map();
    dailyOrders.forEach((row) => {
      if (row.dateKey) {
        const d = new Date(row.dateKey);
        dailyMap.set(d.toLocaleDateString("vi-VN"), Number(row.totalRevenue) || 0);
      }
    });

    const monthlyMap = new Map();
    monthlyOrders.forEach((row) => {
      if (row.monthKey) {
        monthlyMap.set(row.monthKey, Number(row.totalRevenue) || 0);
      }
    });

    const groupByDate = (days) => {
      const result = [];
      for (let i = days; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateString = d.toLocaleDateString("vi-VN");
        result.push({
          date: dateString,
          revenue: dailyMap.get(dateString) || 0,
        });
      }
      return result;
    };

    const groupByMonth = () => {
      const result = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const monthKey = `${year}-${month}`;
        const label = `${d.getMonth() + 1}/${year}`;
        result.push({
          date: label,
          revenue: monthlyMap.get(monthKey) || 0,
        });
      }
      return result;
    };

    const revenueByWeek = groupByDate(6);
    const revenueByMonth = groupByDate(29);
    const revenueByYear = groupByMonth();

    // 6. Top selling products, pending requests, recent orders and low stock (Parallelized)
    const [
      topProductsRaw,
      cancelRequestedCount,
      returnRequestedCount,
      pendingOrdersCount,
      recentOrders,
      lowStockCount,
      lowStockProducts,
    ] = await Promise.all([
      db.OrderItem.findAll({
        attributes: [
          "productId",
          "productName",
          [db.sequelize.fn("SUM", db.sequelize.col("quantity")), "totalSold"],
          [db.sequelize.fn("SUM", db.sequelize.col("subtotal")), "totalRevenue"],
        ],
        include: [
          {
            model: db.Order,
            as: "order",
            attributes: [],
            where: {
              ...VALID_REVENUE_WHERE,
              createdAt: { [Op.gte]: startDate },
            },
            required: true,
          },
        ],
        group: ["productId", "productName"],
        order: [[db.sequelize.fn("SUM", db.sequelize.col("quantity")), "DESC"]],
        limit: 5,
        raw: true,
      }),
      db.Order.count({
        where: { status: "cancel_requested" },
      }),
      db.Order.count({
        include: [
          {
            model: db.OrderItem,
            as: "orderItems",
            where: { returnStatus: "requested" },
            required: true,
          },
        ],
        distinct: true,
      }),
      db.Order.count({
        where: { status: "pending" },
      }),
      db.Order.findAll({
        attributes: [
          "id",
          "orderCode",
          "receiverName",
          "totalPrice",
          "status",
          "paymentStatus",
          "createdAt",
        ],
        order: [["createdAt", "DESC"]],
        limit: 6,
        raw: true,
      }),
      db.Product.count({
        where: {
          isActive: true,
          totalStock: { [Op.lte]: 5 },
        },
      }),
      db.Product.findAll({
        where: {
          isActive: true,
          totalStock: { [Op.lte]: 5 },
        },
        attributes: ["id", "name", "sku", "totalStock", "basePrice"],
        order: [["totalStock", "ASC"]],
        limit: 6,
        raw: true,
      }),
    ]);

    const result = {
      totalProducts,
      todayOrders,
      totalRevenue: period ? totalRevenuePeriod : totalRevenueAllTime,
      totalRevenueAllTime,
      totalProfit,
      totalOrders,
      totalUsers: totalUsersAllTime,
      newUsers,
      change,
      revenueByWeek,
      revenueByMonth,
      revenueByYear,
      topProducts: topProductsRaw,
      cancelRequestedCount,
      returnRequestedCount,
      pendingOrdersCount,
      recentOrders,
      lowStockCount,
      lowStockProducts,
    };

    await setCache(cacheKey, result, 300);
    return result;
  } catch (error) {
    logger.error("Error from AdminService.getDashboardData:", error);
    throw error;
  }
};

const getAdminCounters = async () => {
  const cacheKey = "admin_counters";
  const cached = await getCache(cacheKey);
  if (cached) return cached;

  try {
    const cancelRequestedCount = await db.Order.count({
      where: { status: "cancel_requested" },
    });

    const returnRequestedCount = await db.Order.count({
      include: [
        {
          model: db.OrderItem,
          as: "orderItems",
          where: { returnStatus: "requested" },
          required: true,
        },
      ],
      distinct: true,
    });

    const [lowStockCount, pendingTradeInsCount, inRepairWarrantiesCount, abandonedCartsCount] =
      await Promise.all([
        db.Product.count({
          where: {
            isActive: true,
            totalStock: { [Op.lte]: 5 },
          },
        }),
        db.TradeInRequest.count({ where: { status: "pending" } }),
        db.WarrantyRecord.count({ where: { status: "in_repair" } }),
        db.AbandonedCartLog.count({ where: { recoveredOrderId: null } }),
      ]);

    const result = {
      errCode: 0,
      data: {
        cancelRequestedCount,
        returnRequestedCount,
        lowStockCount,
        pendingTradeInsCount,
        inRepairWarrantiesCount,
        abandonedCartsCount,
      },
    };

    await setCache(cacheKey, result, 15);
    return result;
  } catch (error) {
    logger.error("Error from AdminService.getAdminCounters:", error);
    throw error;
  }
};

const exportRevenueExcel = async () => {
  try {
    const orders = await db.Order.findAll({
      where: VALID_REVENUE_WHERE,
      include: [
        { model: db.User, as: "user", attributes: ["username", "email"] },
      ],
      order: [["createdAt", "DESC"]],
      limit: 5000,
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Báo cáo doanh thu");

    worksheet.columns = [
      { header: "Mã đơn hàng", key: "orderCode", width: 20 },
      { header: "Ngày đặt", key: "createdAt", width: 20 },
      { header: "Khách hàng", key: "customerName", width: 25 },
      { header: "Email", key: "email", width: 25 },
      { header: "Tổng tiền", key: "totalPrice", width: 15 },
      { header: "Phương thức thanh toán", key: "paymentMethod", width: 25 },
      { header: "Trạng thái thanh toán", key: "paymentStatus", width: 20 },
      { header: "Trạng thái đơn hàng", key: "status", width: 20 },
    ];

    orders.forEach((order) => {
      worksheet.addRow({
        orderCode: sanitizeExcelCell(order.orderCode),
        createdAt: order.createdAt.toLocaleString("vi-VN"),
        customerName: sanitizeExcelCell(order.receiverName || order.user?.username),
        email: sanitizeExcelCell(order.user?.email || "N/A"),
        totalPrice: Number(order.totalPrice || 0),
        paymentMethod: sanitizeExcelCell(order.paymentMethod),
        paymentStatus: sanitizeExcelCell(order.paymentStatus),
        status: sanitizeExcelCell(order.status),
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  } catch (error) {
    logger.error("Error from AdminService.exportRevenueExcel:", error);
    throw error;
  }
};

const globalSearch = async (query, userRole = "admin") => {
  const q = (query || "").trim();
  const emptyResult = {
    products: [],
    orders: [],
    users: [],
    warranties: [],
    vouchers: [],
    articles: [],
    brands: [],
    categories: [],
    invoices: [],
    tickets: [],
    tradeIns: [],
  };
  if (!q) return { errCode: 0, data: emptyResult };

  const { hasPermission, PERMISSIONS } = require("../../config/rbac");
  const can = (perm) => hasPermission(userRole, perm);

  const safeFindAll = (model, options, allowed = true) => {
    if (!allowed || !model || typeof model.findAll !== "function") {
      return Promise.resolve([]);
    }
    return model.findAll(options).catch((err) => {
      logger.warn({ err: err?.message }, "globalSearch partial entity error");
      return [];
    });
  };

  const [
    products,
    orders,
    users,
    warranties,
    vouchers,
    articles,
    brands,
    categories,
    invoices,
    tickets,
    tradeIns,
  ] = await Promise.all([
    safeFindAll(
      db.Product,
      {
        where: {
          [Op.or]: [
            { name: { [Op.like]: `%${q}%` } },
            { sku: { [Op.like]: `%${q}%` } },
            { description: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "name", "sku", "basePrice", "totalStock", "sold"],
        include: [
          {
            model: db.ProductImage,
            as: "images",
            attributes: ["imageUrl", "isPrimary"],
            required: false,
          },
        ],
        limit: 10,
      },
      can(PERMISSIONS.PRODUCTS_READ),
    ),

    safeFindAll(
      db.Order,
      {
        where: {
          [Op.or]: [
            { orderCode: { [Op.like]: `%${q}%` } },
            { receiverName: { [Op.like]: `%${q}%` } },
            { receiverPhone: { [Op.like]: `%${q}%` } },
          ],
        },
        include: [
          {
            model: db.User,
            as: "user",
            attributes: ["username", "email", "phone"],
            required: false,
          },
        ],
        attributes: ["id", "orderCode", "totalPrice", "status", "createdAt"],
        limit: 5,
      },
      can(PERMISSIONS.ORDERS_READ),
    ),

    safeFindAll(
      db.User,
      {
        where: {
          [Op.or]: [
            { username: { [Op.like]: `%${q}%` } },
            { email: { [Op.like]: `%${q}%` } },
            { phone: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "username", "email", "phone", "role", "isActive"],
        limit: 5,
      },
      can(PERMISSIONS.USERS_READ),
    ),

    safeFindAll(
      db.WarrantyRecord,
      {
        where: { serialOrImei: { [Op.like]: `%${q}%` } },
        attributes: ["id", "serialOrImei", "status", "orderId", "expiresAt"],
        limit: 5,
      },
      can(PERMISSIONS.WARRANTY_READ),
    ),

    safeFindAll(
      db.Voucher,
      {
        where: {
          [Op.or]: [
            { code: { [Op.like]: `%${q}%` } },
            { name: { [Op.like]: `%${q}%` } },
            { description: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "code", "name", "type", "value", "isActive"],
        limit: 5,
      },
      can(PERMISSIONS.VOUCHERS_READ),
    ),

    safeFindAll(
      db.Article,
      {
        where: {
          [Op.or]: [
            { title: { [Op.like]: `%${q}%` } },
            { slug: { [Op.like]: `%${q}%` } },
            { summary: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "title", "slug", "category", "status", "publishedAt"],
        limit: 5,
      },
      can(PERMISSIONS.ARTICLES_MANAGE),
    ),

    safeFindAll(
      db.Brand,
      {
        where: {
          [Op.or]: [
            { name: { [Op.like]: `%${q}%` } },
            { slug: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "name", "slug", "image"],
        limit: 5,
      },
      can(PERMISSIONS.BRANDS_MANAGE),
    ),

    safeFindAll(
      db.Category,
      {
        where: {
          [Op.or]: [
            { name: { [Op.like]: `%${q}%` } },
            { slug: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "name", "slug", "image"],
        limit: 5,
      },
      can(PERMISSIONS.CATEGORIES_MANAGE),
    ),

    safeFindAll(
      db.OrderInvoice,
      {
        where: {
          [Op.or]: [
            { companyName: { [Op.like]: `%${q}%` } },
            { taxCode: { [Op.like]: `%${q}%` } },
            { invoiceEmail: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "orderId", "companyName", "taxCode", "status"],
        limit: 5,
      },
      can(PERMISSIONS.INVOICES_READ),
    ),

    safeFindAll(
      db.ContactTicket,
      {
        where: {
          [Op.or]: [
            { ticketCode: { [Op.like]: `%${q}%` } },
            { name: { [Op.like]: `%${q}%` } },
            { email: { [Op.like]: `%${q}%` } },
            { subject: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "ticketCode", "name", "email", "subject", "status"],
        limit: 5,
      },
      can(PERMISSIONS.TICKETS_MANAGE),
    ),

    safeFindAll(
      db.TradeInRequest,
      {
        where: {
          [Op.or]: [
            { requestCode: { [Op.like]: `%${q}%` } },
            { customerName: { [Op.like]: `%${q}%` } },
            { customerPhone: { [Op.like]: `%${q}%` } },
            { deviceModel: { [Op.like]: `%${q}%` } },
          ],
        },
        attributes: ["id", "requestCode", "customerName", "deviceModel", "status"],
        limit: 5,
      },
      can(PERMISSIONS.TRADE_IN_READ),
    ),
  ]);

  const formattedProducts = products.map((p) => {
    const plain = p.toJSON ? p.toJSON() : p;
    const primaryImg =
      plain.images?.find((img) => img.isPrimary)?.imageUrl ||
      plain.images?.[0]?.imageUrl ||
      null;
    return {
      ...plain,
      image: primaryImg,
    };
  });

  return {
    errCode: 0,
    data: {
      products: formattedProducts,
      orders,
      users,
      warranties,
      vouchers,
      articles,
      brands,
      categories,
      invoices,
      tickets,
      tradeIns,
    },
  };
};

const syncEmbeddings = async (options = {}) => {
  try {
    return await EmbeddingSyncService.syncAllProducts(options);
  } catch (error) {
    logger.error("Error from AdminService.syncEmbeddings:", error);
    throw error;
  }
};

const getVectorStatus = async () => {
  try {
    return await EmbeddingSyncService.getVectorOpsStatus();
  } catch (error) {
    logger.error("Error from AdminService.getVectorStatus:", error);
    throw error;
  }
};

const reloadVectorIndex = async () => {
  try {
    const count = await VectorIndexService.loadFromDatabase();
    await VectorIndexService.publishEvent({ action: "reload" });
    return {
      errCode: 0,
      errMessage: `Đã nạp lại ${count} vector sản phẩm vào bộ nhớ.`,
      data: VectorIndexService.getStats(),
    };
  } catch (error) {
    logger.error("Error from AdminService.reloadVectorIndex:", error);
    throw error;
  }
};

module.exports = {
  getDashboardData,
  getAdminCounters,
  exportRevenueExcel,
  globalSearch,
  syncEmbeddings,
  getVectorStatus,
  reloadVectorIndex,
};
