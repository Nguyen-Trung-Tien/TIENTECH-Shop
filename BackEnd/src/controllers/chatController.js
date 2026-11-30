const ChatService = require("../services/ai/ChatService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleChat = async (req, res) => {
  try {
    const { message, userId, history = [] } = req.body;
    const isElevated = req.user && ["admin", "root"].includes(req.user.role);
    const effectiveUserId = isElevated
      ? userId || req.user.id
      : req.user?.id || null;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        errCode: 1,
        errMessage: "Thiếu nội dung câu hỏi.",
        error: "Thiếu nội dung câu hỏi.",
      });
    }

    const result = await ChatService.processUserMessage({
      message,
      effectiveUserId,
      history,
    });
    return handleResponse(res, result, 200);
  } catch (error) {
    return handleError(res, error, "handleChat");
  }
};

module.exports = { handleChat };
