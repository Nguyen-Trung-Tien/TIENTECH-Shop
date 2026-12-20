const WarrantyService = require("../services/order/WarrantyService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleLookupWarranty = async (req, res) => {
  try {
    const result = await WarrantyService.lookupBySerial(req.params.serial);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleLookupWarranty");
  }
};

const handleGetMyWarranties = async (req, res) => {
  try {
    const result = await WarrantyService.getMyWarranties(req.user.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetMyWarranties");
  }
};

const handleRegisterWarranty = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await WarrantyService.registerWarranty(req.body, io);
    return handleResponse(res, result, result.errCode === 0 ? 201 : 400);
  } catch (e) {
    return handleError(res, e, "handleRegisterWarranty");
  }
};

const handleGetAllWarranties = async (req, res) => {
  try {
    const result = await WarrantyService.getAllWarranties(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetAllWarranties");
  }
};

const handleUpdateWarrantyClaim = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await WarrantyService.addWarrantyClaim(req.params.id, req.body, req.user.id, io);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUpdateWarrantyClaim");
  }
};

const handleRequestWarrantyClaim = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await WarrantyService.requestCustomerClaim(req.params.id, req.body, req.user.id, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "handleRequestWarrantyClaim");
  }
};

const handleDeleteWarranty = async (req, res) => {
  try {
    const result = await WarrantyService.deleteWarranty(req.params.id, req.user.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "handleDeleteWarranty");
  }
};

module.exports = {
  handleLookupWarranty,
  handleGetMyWarranties,
  handleGetAllWarranties,
  handleRegisterWarranty,
  handleUpdateWarrantyClaim,
  handleRequestWarrantyClaim,
  handleDeleteWarranty,
};
