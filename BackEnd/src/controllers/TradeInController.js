const TradeInService = require("../services/ai/TradeInService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleEstimateTradeIn = async (req, res) => {
  try {
    const estimate = await TradeInService.estimateWithAI(req.body);
    return handleResponse(res, { errCode: 0, errMessage: "OK", data: estimate });
  } catch (e) {
    return handleError(res, e, "handleEstimateTradeIn");
  }
};

const handleCreateTradeInRequest = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await TradeInService.createRequest(req.user?.id || null, req.body, io);
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleCreateTradeInRequest");
  }
};

const handleGetMyTradeInRequests = async (req, res) => {
  try {
    const result = await TradeInService.getMyRequests(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetMyTradeInRequests");
  }
};

const handleGetAllTradeInRequests = async (req, res) => {
  try {
    const result = await TradeInService.getAllRequests(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetAllTradeInRequests");
  }
};

const handleUpdateTradeInQuote = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await TradeInService.updateRequestQuote(req.params.id, req.body, io);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUpdateTradeInQuote");
  }
};

const handleDeleteTradeInRequest = async (req, res) => {
  try {
    const result = await TradeInService.deleteRequest(req.params.id, req.user.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "handleDeleteTradeInRequest");
  }
};

module.exports = {
  handleEstimateTradeIn,
  handleCreateTradeInRequest,
  handleGetMyTradeInRequests,
  handleGetAllTradeInRequests,
  handleUpdateTradeInQuote,
  handleDeleteTradeInRequest,
};
