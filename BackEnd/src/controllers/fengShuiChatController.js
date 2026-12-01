const FengShuiService = require("../services/ai/FengShuiService");
const { getFengShuiDetail, getAllElementsMetadata } = require("../utils/fortuneUtils");
const ServiceResult = require("../utils/serviceResult");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetFengShuiDetail = async (req, res) => {
  try {
    const rawYear = req.query.birthYear || req.query.year || 1998;
    const year = parseInt(rawYear, 10) || 1998;
    const gender = req.query.gender || "male";

    const detail = getFengShuiDetail(year, gender);
    const elements = getAllElementsMetadata();

    return handleResponse(
      res,
      ServiceResult.success({ ...detail, elements }, "OK")
    );
  } catch (error) {
    return handleError(res, error, "fengShuiChatController.handleGetFengShuiDetail");
  }
};

const handleFengShuiChat = async (req, res) => {
  try {
    const { birthYear, message } = req.body;

    if (!birthYear || !message) {
      return handleResponse(
        res,
        ServiceResult.error("Thiếu năm sinh hoặc câu hỏi.", 1, 400)
      );
    }

    const result = await FengShuiService.getFengShuiAdvice(req.body);
    return handleResponse(res, result);
  } catch (error) {
    return handleError(res, error, "fengShuiChatController.handleFengShuiChat");
  }
};

module.exports = {
  handleGetFengShuiDetail,
  handleFengShuiChat,
};
