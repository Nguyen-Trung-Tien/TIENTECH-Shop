const express = require("express");
const router = express.Router();
const BrandController = require("../controllers/BrandController");
const upload = require("./multer");
const {
  authenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { setPublicCache } = require("../middleware/cacheControlMiddleware");
const { uploadMutationLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");
const { brandCreateSchema, brandUpdateSchema, idParamSchema } = require("../utils/zodSchemas");

router.get("/get-all", setPublicCache(300, 60), BrandController.handleGetAllBrands);
router.get("/get-by-id/:id", setPublicCache(300, 60), BrandController.handleGetBrandById);
router.get("/get-by-slug/:slug", setPublicCache(300, 60), BrandController.handleGetBrandBySlug);

router.post(
  "/create",
  authenticateToken,
  authorizePermission(PERMISSIONS.BRANDS_MANAGE),
  uploadMutationLimiter,
  upload.single("image"),
  validate(brandCreateSchema),
  BrandController.handleCreateBrand
);

router.put(
  "/update/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.BRANDS_MANAGE),
  uploadMutationLimiter,
  upload.single("image"),
  validate(brandUpdateSchema),
  BrandController.handleUpdateBrand
);

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.BRANDS_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  BrandController.handleDeleteBrand
);

module.exports = router;
