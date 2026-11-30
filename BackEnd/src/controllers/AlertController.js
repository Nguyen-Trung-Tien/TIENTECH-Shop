const ProductAlertService = require("../services/marketing/ProductAlertService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleSubscribeAlert = async (req, res) => {
  try {
    const result = await ProductAlertService.subscribe(req.user.id, req.body);
    return handleResponse(res, result, result.errCode === 0 ? 201 : 400);
  } catch (e) {
    return handleError(res, e, "handleSubscribeAlert");
  }
};

const handleGetMyAlerts = async (req, res) => {
  try {
    const result = await ProductAlertService.getMyAlerts(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetMyAlerts");
  }
};

const handleUnsubscribeAlert = async (req, res) => {
  try {
    const result = await ProductAlertService.unsubscribe(req.user.id, req.params.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUnsubscribeAlert");
  }
};

module.exports = {
  handleSubscribeAlert,
  handleGetMyAlerts,
  handleUnsubscribeAlert,
};
