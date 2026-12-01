const ProductVariantService = require("../services/catalog/ProductVariantService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetByProduct = async (req, res) => {
  try {
    const result = await ProductVariantService.getVariantsByProductId(
      req.params.productId
    );
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "ProductVariantController.handleGetByProduct");
  }
};

const handleCreate = async (req, res) => {
  try {
    const result = await ProductVariantService.createVariant(req.body);
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "ProductVariantController.handleCreate");
  }
};

const handleUpdate = async (req, res) => {
  try {
    const result = await ProductVariantService.updateVariant(
      req.params.id,
      req.body
    );
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "ProductVariantController.handleUpdate");
  }
};

const handleDelete = async (req, res) => {
  try {
    const result = await ProductVariantService.deleteVariant(req.params.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "ProductVariantController.handleDelete");
  }
};

module.exports = {
  handleGetByProduct,
  handleCreate,
  handleUpdate,
  handleDelete,
};
