const ReviewService = require("../services/marketing/ReviewService");
const { uploadToCloudinary } = require("../config/cloudinaryConfig");
const { handleResponse, handleError, sendError } = require("../utils/controllerHelper");
const { validateImageBuffer } = require("../utils/imageValidator");

const handleGetReviewsByProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const userId = req.user?.id || null;
    const rating = req.query.rating || null;
    const hasImage = req.query.hasImage === "true" || req.query.hasImage === true;

    const data = await ReviewService.getReviewsByProduct(
      productId,
      page,
      limit,
      userId,
      rating,
      hasImage
    );
    return handleResponse(res, data, 200);
  } catch (e) {
    return handleError(res, e, "handleGetReviewsByProduct");
  }
};

const handleCreateReview = async (req, res) => {
  try {
    const { productId, rating, comment, images } = req.body;
    if (productId === undefined || productId === null || productId === "") {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "productId", issue: "REQUIRED" },
      ]);
    }

    const numRating = Number(rating);
    if (isNaN(numRating) || numRating < 1 || numRating > 5) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "rating", issue: "OUT_OF_RANGE_1_TO_5" },
      ]);
    }

    if (!comment || !comment.trim()) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "comment", issue: "REQUIRED" },
      ]);
    }

    const pendingImages = [];
    if (images && Array.isArray(images)) {
      for (const img of images) {
        if (typeof img === "string" && img.startsWith("data:image")) {
          const parts = img.split(",");
          if (parts[1]) {
            const buffer = Buffer.from(parts[1], "base64");
            if (!validateImageBuffer(buffer)) {
              return sendError(res, "VALIDATION_ERROR", 400, [
                { field: "images", issue: "INVALID_IMAGE_MAGIC_BYTES" },
              ]);
            }
            pendingImages.push({ type: "buffer", buffer });
          }
        } else if (typeof img === "string" && img.startsWith("http")) {
          pendingImages.push({ type: "url", url: img });
        }
      }
    }

    // Check purchase & review eligibility BEFORE uploading any images to Cloudinary
    const eligibility = await ReviewService.checkReviewEligibility(req.user.id, productId);
    if (eligibility.errCode !== 0) {
      return handleResponse(res, eligibility, 400);
    }

    const imageUrls = [];
    for (const item of pendingImages) {
      if (item.type === "buffer") {
        const uploadRes = await uploadToCloudinary(item.buffer, "reviews");
        imageUrls.push(uploadRes.secure_url);
      } else {
        imageUrls.push(item.url);
      }
    }

    const data = await ReviewService.createReview({
      userId: req.user.id,
      productId,
      rating,
      comment,
      images: imageUrls,
    });
    return handleResponse(res, data, 201);
  } catch (e) {
    return handleError(res, e, "handleCreateReview");
  }
};

const handleUpdateReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const data = req.body;
    const user = req.user;

    const result = await ReviewService.updateReview(reviewId, data, user);
    return handleResponse(res, result, 200);
  } catch (e) {
    return handleError(res, e, "handleUpdateReview");
  }
};

const handleDeleteReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const user = req.user;

    const result = await ReviewService.deleteReview(reviewId, user);
    return handleResponse(res, result, 200);
  } catch (e) {
    return handleError(res, e, "handleDeleteReview");
  }
};

const handleGetAllReviewsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const rating = req.query.rating || "";
    const status = req.query.status || "";

    const data = await ReviewService.getAllReviewsAdmin(
      page,
      limit,
      rating,
      status
    );
    return handleResponse(res, data, 200);
  } catch (e) {
    return handleError(res, e, "handleGetAllReviewsAdmin");
  }
};

const handleGetReviewsByUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const data = await ReviewService.getReviewsByUser(userId, page, limit);
    return handleResponse(res, data, 200);
  } catch (e) {
    return handleError(res, e, "handleGetReviewsByUser");
  }
};

const handleToggleLikeReview = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const data = await ReviewService.toggleLikeReview(id, userId);
    return handleResponse(res, data, 200);
  } catch (e) {
    return handleError(res, e, "handleToggleLikeReview");
  }
};

const handleGetPendingReviewProducts = async (req, res) => {
  try {
    const userId = req.user.id;
    const data = await ReviewService.getPendingReviewProducts(userId);
    return handleResponse(res, data, 200);
  } catch (e) {
    return handleError(res, e, "handleGetPendingReviewProducts");
  }
};

const handleCheckReviewEligibility = async (req, res) => {
  try {
    const productId = Number(req.params.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: "productId", issue: "INVALID_ID" },
      ]);
    }
    const result = await ReviewService.checkReviewEligibility(req.user.id, productId);
    return handleResponse(
      res,
      {
        errCode: 0,
        data: {
          eligible: result.errCode === 0,
          reasonCode: result.errCode,
          message: result.errMessage || null,
        },
      },
      200
    );
  } catch (e) {
    return handleError(res, e, "handleCheckReviewEligibility");
  }
};

module.exports = {
  handleGetReviewsByProduct,
  handleCreateReview,
  handleDeleteReview,
  handleUpdateReview,
  handleGetAllReviewsAdmin,
  handleGetReviewsByUser,
  handleToggleLikeReview,
  handleGetPendingReviewProducts,
  handleCheckReviewEligibility,
};
