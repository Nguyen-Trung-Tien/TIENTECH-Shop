const AbandonedCartQueryService = require("../services/common/AbandonedCartQueryService");
const AbandonedCartRecoveryService = require("../services/order/AbandonedCartRecoveryService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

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
    );
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleSendCartReminder");
  }
};

module.exports = {
  handleGetAbandonedCarts,
  handleRunReminders,
  handleSendCartReminder,
};
