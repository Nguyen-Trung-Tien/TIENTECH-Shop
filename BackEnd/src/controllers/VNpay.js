const VnpayService = require("../services/order/VnpayService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleCreateVnpayPayment = async (req, res) => {
  try {
    let ipAddr =
      req.headers["x-forwarded-for"] ||
      req.socket?.remoteAddress ||
      "127.0.0.1";
    if (ipAddr.includes(",")) ipAddr = ipAddr.split(",")[0];
    if (ipAddr === "::1") ipAddr = "127.0.0.1";

    const result = await VnpayService.createPaymentUrl({
      orderCode: req.body?.orderCode,
      user: req.user,
      clientIp: ipAddr,
    });
    return handleResponse(res, result, result?.statusCode || 200);
  } catch (err) {
    return handleError(res, err, "VNpay.handleCreateVnpayPayment");
  }
};

const handleVnpayReturn = async (req, res) => {
  try {
    const result = await VnpayService.processReturn(req.query);
    if (result.redirectUrl) {
      return res.redirect(result.redirectUrl);
    }
    return handleResponse(res, result, result?.statusCode || 400);
  } catch (err) {
    return handleError(res, err, "VNpay.handleVnpayReturn");
  }
};

const handleVnpayIPN = async (req, res) => {
  try {
    const result = await VnpayService.processIPN(req.query);
    return res.status(200).json(result);
  } catch {
    return res.status(200).json({ RspCode: "99", Message: "Unknown error" });
  }
};

module.exports = {
  handleCreateVnpayPayment,
  handleVnpayReturn,
  handleVnpayIPN,
  extractOrderCodeFromTxnRef: VnpayService.extractOrderCodeFromTxnRef,
};
