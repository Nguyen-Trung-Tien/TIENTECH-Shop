const AbandonedCartQueryService = require("../services/common/AbandonedCartQueryService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetAbandonedCarts = async (req, res) => {
  try {
    const result = await AbandonedCartQueryService.getAbandonedCarts(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleGetAbandonedCarts");
  }
};

module.exports = {
  handleGetAbandonedCarts,
};
