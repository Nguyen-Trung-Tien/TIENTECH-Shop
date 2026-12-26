const ChatService = require("../services/ai/ChatService");
const VisionAIService = require("../services/ai/VisionAIService");
const PricePredictorService = require("../services/ai/PricePredictorService");
const FengShuiService = require("../services/ai/FengShuiService");
const { getFengShuiDetail, getAllElementsMetadata } = require("../utils/fortuneUtils");
const ServiceResult = require("../utils/serviceResult");
const { isStaffRole } = require("../config/rbac");
const { handleResponse, handleError, sendError } = require("../utils/controllerHelper");

const handleChat = async (req, res) => {
  try {
    const { message, userId, history = [] } = req.body;
    const isElevated = Boolean(req.user && isStaffRole(req.user.role));
    const effectiveUserId = isElevated
      ? userId || req.user.id
      : req.user?.id || null;

    if (!message || typeof message !== "string" || !message.trim()) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "message", issue: "REQUIRED" },
      ]);
    }

    const result = await ChatService.processUserMessage({
      message,
      effectiveUserId,
      history,
    });
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "AIController.handleChat");
  }
};

const handleVisualSearch = async (req, res) => {
  try {
    const { image } = req.body;
    const result = await VisionAIService.visualSearch(image);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "AIController.handleVisualSearch");
  }
};

const handlePricePredict = async (req, res) => {
  try {
    const { productId } = req.body;
    const result = await PricePredictorService.getPricePrediction(productId);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "AIController.handlePricePredict");
  }
};

const handleGetFengShuiDetail = async (req, res) => {
  try {
    const rawYear = req.query.birthYear || req.query.year || 1998;
    const year = parseInt(rawYear, 10) || 1998;
    const gender = req.query.gender || "male";

    const detail = getFengShuiDetail(year, gender);
    const elements = getAllElementsMetadata();

    return handleResponse(
      res,
      ServiceResult.success({ ...detail, elements }, "OK"),
      200,
    );
  } catch (error) {
    return handleError(res, error, "AIController.handleGetFengShuiDetail");
  }
};

const handleFengShuiChat = async (req, res) => {
  try {
    const { birthYear, message } = req.body;

    if (!birthYear || !message) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: !birthYear ? "birthYear" : "message", issue: "REQUIRED" },
      ]);
    }

    const result = await FengShuiService.getFengShuiAdvice(req.body);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "AIController.handleFengShuiChat");
  }
};

module.exports = {
  handleChat,
  handleVisualSearch,
  handlePricePredict,
  handleGetFengShuiDetail,
  handleFengShuiChat,
};
