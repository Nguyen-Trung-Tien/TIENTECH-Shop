const AbandonedCartQueryService = require("../services/common/AbandonedCartQueryService");
const AbandonedCartRecoveryService = require("../services/order/AbandonedCartRecoveryService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetLiveAbandonedCarts = async (req, res) => {
  try {
    const result = await AbandonedCartQueryService.getLiveAbandonedCarts(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleGetLiveAbandonedCarts");
  }
};

const handleGetAbandonedCarts = async (req, res) => {
  try {
    const result = await AbandonedCartQueryService.getAbandonedCarts(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleGetAbandonedCarts");
  }
};

const handleRunReminders = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await AbandonedCartRecoveryService.scanAndNotify(io);
    return handleResponse(res, { errCode: 0, data: result });
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleRunReminders");
  }
};

const handleSendCartReminder = async (req, res) => {
  try {
    const io = req.app.get("io");
    const result = await AbandonedCartRecoveryService.sendReminderForCart(
      Number(req.params.cartId),
      io,
      req.body || {},
    );
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleSendCartReminder");
  }
};

const handleDeleteAbandonedCartLog = async (req, res) => {
  try {
    const result = await AbandonedCartQueryService.deleteAbandonedCartLog(
      Number(req.params.id),
      req.user.id,
    );
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleDeleteAbandonedCartLog");
  }
};

module.exports = {
  handleGetLiveAbandonedCarts,
  handleGetAbandonedCarts,
  handleRunReminders,
  handleSendCartReminder,
  handleDeleteAbandonedCartLog,
};
