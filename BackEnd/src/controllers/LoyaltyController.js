const LoyaltyService = require("../services/marketing/LoyaltyService");
const { hasPermission, PERMISSIONS } = require("../config/rbac");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetSummary = async (req, res) => {
  try {
    const result = await LoyaltyService.getLoyaltySummary(req.user.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleGetSummary");
  }
};

const handleGetHistory = async (req, res) => {
  try {
    const result = await LoyaltyService.getLoyaltyHistory(req.user.id, req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleGetHistory");
  }
};

const handleGetMyVouchers = async (req, res) => {
  try {
    const result = await LoyaltyService.getMyRedeemedVouchers(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleGetMyVouchers");
  }
};

const handleGetAdminOverview = async (_req, res) => {
  try {
    const result = await LoyaltyService.getAdminOverview();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleGetAdminOverview");
  }
};

const handleGetAdminTransactions = async (req, res) => {
  try {
    const result = await LoyaltyService.getAdminTransactions(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleGetAdminTransactions");
  }
};

const handleListRewards = async (req, res) => {
  try {
    const includeInactive = req.user && hasPermission(req.user.role, PERMISSIONS.LOYALTY_MANAGE) && req.query.all === "true";
    const result = await LoyaltyService.listRewards({ includeInactive });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleListRewards");
  }
};

const handleRedeem = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await LoyaltyService.redeemReward(req.user.id, req.body.rewardId, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleRedeem");
  }
};

const handleCreateReward = async (req, res) => {
  try {
    const result = await LoyaltyService.createReward(req.body);
    return handleResponse(res, result, result.statusCode || 201);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleCreateReward");
  }
};

const handleUpdateReward = async (req, res) => {
  try {
    const result = await LoyaltyService.updateReward(req.params.id, req.body);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleUpdateReward");
  }
};

const handleDeleteReward = async (req, res) => {
  try {
    const result = await LoyaltyService.deleteReward(req.params.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleDeleteReward");
  }
};

const handleAdjustPoints = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await LoyaltyService.adjustUserPoints(req.body, req.user.id, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "LoyaltyController.handleAdjustPoints");
  }
};

module.exports = {
  handleGetSummary,
  handleGetHistory,
  handleGetMyVouchers,
  handleListRewards,
  handleRedeem,
  handleCreateReward,
  handleUpdateReward,
  handleDeleteReward,
  handleAdjustPoints,
  handleGetAdminOverview,
  handleGetAdminTransactions,
};
