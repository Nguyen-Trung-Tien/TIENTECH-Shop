const AuditLogService = require("../services/common/AuditLogService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleGetAuditLogs = async (req, res) => {
  try {
    const result = await AuditLogService.getAuditLogs(req.query);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "AuditLogController.handleGetAuditLogs");
  }
};

module.exports = {
  handleGetAuditLogs,
};
