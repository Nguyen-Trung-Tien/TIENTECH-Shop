const InventoryLogService = require("../services/common/InventoryLogService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetInventoryLogs = async (req, res) => {
  try {
    const result = await InventoryLogService.getInventoryLogs(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "InventoryLogController.handleGetInventoryLogs");
  }
};

const handleAdjustStock = async (req, res) => {
  try {
    const result = await InventoryLogService.adjustStock(req.body, req.user?.id);
    return handleResponse(res, result, result.errCode === 0 ? 201 : result.statusCode || 400);
  } catch (e) {
    return handleError(res, e, "InventoryLogController.handleAdjustStock");
  }
};

const handleGetInventoryOverview = async (_req, res) => {
  try {
    const result = await InventoryLogService.getInventoryOverview();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "InventoryLogController.handleGetInventoryOverview");
  }
};

const handleGetStockSnapshot = async (req, res) => {
  try {
    const result = await InventoryLogService.getStockSnapshot(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "InventoryLogController.handleGetStockSnapshot");
  }
};

const handleBatchAdjustStock = async (req, res) => {
  try {
    const result = await InventoryLogService.batchAdjustStock(req.body, req.user?.id);
    return handleResponse(res, result, result.errCode === 0 ? 201 : result.statusCode || 400);
  } catch (e) {
    return handleError(res, e, "InventoryLogController.handleBatchAdjustStock");
  }
};

module.exports = {
  handleGetInventoryLogs,
  handleGetInventoryOverview,
  handleGetStockSnapshot,
  handleAdjustStock,
  handleBatchAdjustStock,
};
