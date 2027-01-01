const AdminService = require("../services/common/AdminService");
const AdminAIService = require("../services/ai/AdminAIService");
const RevenueForecastService = require("../services/ai/RevenueForecastService");
const ServiceResult = require("../utils/serviceResult");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const getDashboard = async (req, res) => {
  try {
    const { period } = req.query;
    const data = await AdminService.getDashboardData(period);
    return handleResponse(res, ServiceResult.success(data, "OK"));
  } catch (e) {
    return handleError(res, e, "AdminController.getDashboard");
  }
};

const getAdminCounters = async (req, res) => {
  try {
    const result = await AdminService.getAdminCounters();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.getAdminCounters");
  }
};

const handleExportRevenue = async (req, res) => {
  try {
    const buffer = await AdminService.exportRevenueExcel();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Bao-cao-doanh-thu.xlsx"
    );
    return res.send(buffer);
  } catch (e) {
    return handleError(res, e, "AdminController.handleExportRevenue");
  }
};

const handleAIInsights = async (req, res) => {
  try {
    const result = await AdminAIService.getAIInsights();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleAIInsights");
  }
};

const handleGenerateDescription = async (req, res) => {
  try {
    const { name, keywords } = req.body;
    if (!name) {
      return handleResponse(res, ServiceResult.error("Thiếu tên sản phẩm.", 1, 400));
    }
    const result = await AdminAIService.generateProductDescription(name, keywords);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleGenerateDescription");
  }
};

const handleGlobalSearch = async (req, res) => {
  try {
    const { q } = req.query;
    const result = await AdminService.globalSearch(q, req.user?.role);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleGlobalSearch");
  }
};

const handleSyncEmbeddings = async (req, res) => {
  try {
    const io = typeof req.app?.get === "function" ? req.app.get("io") : null;
    const mode = req.body?.mode || "missing";
    const result = await AdminService.syncEmbeddings({ mode, io });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleSyncEmbeddings");
  }
};

const handleGetVectorStatus = async (req, res) => {
  try {
    const result = await AdminService.getVectorStatus();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleGetVectorStatus");
  }
};

const handleReloadVectorIndex = async (req, res) => {
  try {
    const result = await AdminService.reloadVectorIndex();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleReloadVectorIndex");
  }
};

const handleRevenueForecast = async (req, res) => {
  try {
    const result = await RevenueForecastService.getRevenueForecast();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AdminController.handleRevenueForecast");
  }
};

module.exports = {
  getDashboard,
  getAdminCounters,
  handleExportRevenue,
  handleAIInsights,
  handleGenerateDescription,
  handleGlobalSearch,
  handleSyncEmbeddings,
  handleGetVectorStatus,
  handleReloadVectorIndex,
  handleRevenueForecast,
};
