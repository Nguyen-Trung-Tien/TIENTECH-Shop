const express = require("express");
const router = express.Router();
const ReviewController = require("../controllers/ReviewController");
const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizeRole,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");

const { validate } = require("../middleware/zodMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { reviewSchema, updateReviewSchema, idParamSchema } = require("../utils/zodSchemas");
const { reviewMutationLimiter } = require("../middleware/rateLimiter");

router.get("/product/:productId", optionalAuthenticateToken, ReviewController.handleGetReviewsByProduct);
router.get(
  "/eligibility/:productId",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  ReviewController.handleCheckReviewEligibility
);
router.post(
  "/create",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  reviewMutationLimiter,
  validate(reviewSchema),
  ReviewController.handleCreateReview
);
router.put(
  "/update/:id",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  reviewMutationLimiter,
  validate(updateReviewSchema),
  checkResourceOwnership("Review", "id", "userId", { bypassPermission: PERMISSIONS.REVIEWS_MANAGE }),
  ReviewController.handleUpdateReview
);

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  reviewMutationLimiter,
  validate(idParamSchema),
  checkResourceOwnership("Review", "id", "userId", { bypassPermission: PERMISSIONS.REVIEWS_MANAGE }),
  ReviewController.handleDeleteReview
);
router.get(
  "/user",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  ReviewController.handleGetReviewsByUser
);
router.get(
  "/pending",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  ReviewController.handleGetPendingReviewProducts
);
router.post(
  "/like/:id",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  validate(idParamSchema),
  ReviewController.handleToggleLikeReview
);
router.get(
  "/get-all",
  authenticateToken,
  authorizePermission(PERMISSIONS.REVIEWS_READ),
  ReviewController.handleGetAllReviewsAdmin
);
module.exports = router;
