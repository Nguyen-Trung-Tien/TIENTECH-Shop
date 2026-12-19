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

module.exports = {
  handleGetInventoryLogs,
  handleAdjustStock,
};
