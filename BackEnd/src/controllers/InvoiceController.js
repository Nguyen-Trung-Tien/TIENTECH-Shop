const InvoiceService = require("../services/order/InvoiceService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleRequestInvoice = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await InvoiceService.requestInvoice(req.user.id, req.body, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleRequestInvoice");
  }
};

const handleGetInvoiceByOrder = async (req, res) => {
  try {
    const result = await InvoiceService.getInvoiceByOrder(req.params.orderId, req.user);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleGetInvoiceByOrder");
  }
};

const handleListMyInvoices = async (req, res) => {
  try {
    const result = await InvoiceService.listMyInvoices(req.user.id, req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleListMyInvoices");
  }
};

const handleListAdminInvoices = async (req, res) => {
  try {
    const result = await InvoiceService.listAdminInvoices(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleListAdminInvoices");
  }
};

const handleIssueInvoice = async (req, res) => {
  try {
    const io = req.app?.get?.("io") || null;
    const result = await InvoiceService.updateInvoiceStatus(req.params.id, req.body, io);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleIssueInvoice");
  }
};

const handleDeleteInvoice = async (req, res) => {
  try {
    const result = await InvoiceService.deleteInvoice(req.params.id, req.user.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (e) {
    return handleError(res, e, "InvoiceController.handleDeleteInvoice");
  }
};

module.exports = {
  handleRequestInvoice,
  handleGetInvoiceByOrder,
  handleListMyInvoices,
  handleListAdminInvoices,
  handleIssueInvoice,
  handleDeleteInvoice,
};
