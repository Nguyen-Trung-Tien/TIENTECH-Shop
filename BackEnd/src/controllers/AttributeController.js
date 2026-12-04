const AttributeService = require("../services/catalog/AttributeService");
const { handleResponse, handleError, sendError } = require("../utils/controllerHelper");

/**
 * Controller xử lý các yêu cầu liên quan đến Thuộc tính (Attribute)
 */
const handleGetAllAttributes = async (req, res) => {
  try {
    const result = await AttributeService.getAllAttributesForAdmin();
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleGetAllAttributes");
  }
};

const handleGetAttributeByCode = async (req, res) => {
  try {
    const { code } = req.params;
    if (!code) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "code", issue: "REQUIRED" },
      ]);
    }
    const result = await AttributeService.getAttributeByCode(code);
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleGetAttributeByCode");
  }
};

module.exports = {
  handleGetAllAttributes,
  handleGetAttributeByCode
};
