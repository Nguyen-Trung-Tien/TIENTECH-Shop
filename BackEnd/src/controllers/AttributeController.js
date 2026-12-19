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

const handleCreateAttribute = async (req, res) => {
  try {
    const result = await AttributeService.createAttribute(req.body);
    return handleResponse(res, result, result.statusCode || 201);
  } catch (error) {
    return handleError(res, error, "handleCreateAttribute");
  }
};

const handleUpdateAttribute = async (req, res) => {
  try {
    const result = await AttributeService.updateAttribute(req.params.id, req.body);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "handleUpdateAttribute");
  }
};

const handleDeleteAttribute = async (req, res) => {
  try {
    const result = await AttributeService.deleteAttribute(req.params.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "handleDeleteAttribute");
  }
};

const handleAddAttributeValue = async (req, res) => {
  try {
    const result = await AttributeService.addAttributeValue(req.params.id, req.body.value);
    return handleResponse(res, result, result.statusCode || 201);
  } catch (error) {
    return handleError(res, error, "handleAddAttributeValue");
  }
};

const handleDeleteAttributeValue = async (req, res) => {
  try {
    const result = await AttributeService.deleteAttributeValue(req.params.valueId);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "handleDeleteAttributeValue");
  }
};

module.exports = {
  handleGetAllAttributes,
  handleGetAttributeByCode,
  handleCreateAttribute,
  handleUpdateAttribute,
  handleDeleteAttribute,
  handleAddAttributeValue,
  handleDeleteAttributeValue,
};
