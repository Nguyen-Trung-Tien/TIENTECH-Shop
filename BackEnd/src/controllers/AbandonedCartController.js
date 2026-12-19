const AbandonedCartService = require("../services/common/AbandonedCartService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetAbandonedCarts = async (req, res) => {
  try {
    const result = await AbandonedCartService.getAbandonedCarts(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AbandonedCartController.handleGetAbandonedCarts");
  }
};

module.exports = {
  handleGetAbandonedCarts,
};
