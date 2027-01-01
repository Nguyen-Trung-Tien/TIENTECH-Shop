const express = require("express");
const router = express.Router();
const ProductController = require("../controllers/ProductController");
const upload = require("./multer");
const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const {
  createProductSchema,
  updateProductSchema,
  compareAiVerdictSchema,
  idParamSchema,
} = require("../utils/zodSchemas");
const { aiApiLimiter, uploadMutationLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");
const { aiQuotaGuard } = require("../middleware/aiQuotaMiddleware");

router.post(
  "/create-new-product",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  uploadMutationLimiter,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "images", maxCount: 20 },
  ]),
  validate(createProductSchema),
  ProductController.handleCreateProduct,
);
router.get("/get-all-product", optionalAuthenticateToken, ProductController.handleGetAllProducts);
router.get("/home-data", ProductController.handleGetHomePageData);
router.get("/get-product/:id", ProductController.handleGetProductById);
router.get("/get-product-by-slug/:slug", ProductController.handleGetProductBySlug);
router.get("/search", ProductController.handleSearchProducts);
router.get("/search-suggest", ProductController.handleSearchSuggestions);

router.put(
  "/update-product/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  uploadMutationLimiter,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "images", maxCount: 20 },
  ]),
  validate(updateProductSchema),
  ProductController.handleUpdateProduct,
);
router.delete(
  "/delete-product/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  ProductController.handleDeleteProduct,
);

router.get("/discounted", ProductController.handleGetDiscountedProducts);
router.get("/flash-sale", ProductController.handleGetFlashSaleProducts);
router.get("/filter", optionalAuthenticateToken, ProductController.handleFilterProducts);
router.get("/recommend/:id", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), ProductController.handleRecommendProducts);
router.get("/smart-recommendations/:id", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), ProductController.handleGetSmartRecommendations);
router.get("/personalized", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), ProductController.handleGetPersonalizedRecommendations);
router.get(
  "/recommend-fortune",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  ProductController.handleRecommendFortuneProducts,
);
router.get("/semantic-search", optionalAuthenticateToken, aiApiLimiter, aiQuotaGuard(), ProductController.handleSemanticSearch);
router.get("/compare", ProductController.handleCompareProducts);
router.post(
  "/compare/ai-verdict",
  optionalAuthenticateToken,
  aiApiLimiter,
  aiQuotaGuard(),
  validate(compareAiVerdictSchema),
  ProductController.handleCompareAiVerdict,
);

module.exports = router;
