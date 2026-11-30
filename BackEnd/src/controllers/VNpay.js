const VnpayService = require("../services/order/VnpayService");

const sendVnpayJson = (res, statusCode, errCode, errMessage, data = null) =>
  res.status(statusCode).json({
    status: statusCode >= 400 ? "ERROR" : "OK",
    statusCode,
    errCode,
    errMessage,
    message: errMessage,
    data,
  });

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
    return sendVnpayJson(
      res,
      result.statusCode || 200,
      result.errCode,
      result.errMessage,
      result.data || null,
    );
  } catch {
    return sendVnpayJson(res, 500, -1, "Lỗi máy chủ nội bộ.");
  }
};

const handleVnpayReturn = async (req, res) => {
  try {
    const result = await VnpayService.processReturn(req.query);
    if (result.redirectUrl) {
      return res.redirect(result.redirectUrl);
    }
    return sendVnpayJson(
      res,
      result.statusCode || 400,
      result.errCode,
      result.errMessage,
      null,
    );
  } catch {
    return sendVnpayJson(res, 500, -1, "Lỗi máy chủ nội bộ.");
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
