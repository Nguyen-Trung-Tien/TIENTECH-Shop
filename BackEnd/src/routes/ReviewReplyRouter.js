const express = require("express");
const router = express.Router();
const ReviewReplyController = require("../controllers/ReviewReplyController");
const {
  authenticateToken,
  authorizeRole,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { reviewReplySchema, idParamSchema } = require("../utils/zodSchemas");

router.get("/review/:reviewId", ReviewReplyController.handleGetRepliesByReview);

router.post(
  "/create",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  validate(reviewReplySchema),
  ReviewReplyController.handleCreateReply
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  validate(idParamSchema),
  checkResourceOwnership("ReviewReply", "id", "userId", {
    bypassPermission: PERMISSIONS.REVIEWS_MANAGE,
  }),
  ReviewReplyController.handleDeleteReply
);

module.exports = router;
