const ShippingProviderService = require("../services/shipping/ShippingProviderService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleCalculateFee = async (req, res) => {
  try {
    const result = await ShippingProviderService.calculateFeeAsync(req.body);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "ShippingController.handleCalculateFee");
  }
};

const handleCreateShipment = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await ShippingProviderService.createShipment(req.params.orderId, req.body, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "ShippingController.handleCreateShipment");
  }
};

const handleWebhook = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await ShippingProviderService.handleWebhook(
      req.params.provider,
      req.body,
      req.headers,
      io,
      req.rawBody || null,
    );
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "ShippingController.handleWebhook");
  }
};

module.exports = {
  handleCalculateFee,
  handleCreateShipment,
  handleWebhook,
};
