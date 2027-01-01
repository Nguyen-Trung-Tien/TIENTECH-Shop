const express = require("express");
const router = express.Router();
const CategoryController = require("../controllers/CategoryController");
const upload = require("./multer");
const {
  authenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { setPublicCache } = require("../middleware/cacheControlMiddleware");
const { uploadMutationLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");
const { categoryCreateSchema, categoryUpdateSchema, idParamSchema } = require("../utils/zodSchemas");

router.get("/get-all", setPublicCache(300, 60), CategoryController.handleGetAllCategories);
router.get("/get-by-id/:id", setPublicCache(300, 60), CategoryController.handleGetCategoryById);
router.get("/get-by-slug/:slug", setPublicCache(300, 60), CategoryController.handleGetCategoryBySlug);

router.post(
  "/create",
  authenticateToken,
  authorizePermission(PERMISSIONS.CATEGORIES_MANAGE),
  uploadMutationLimiter,
  upload.single("image"),
  validate(categoryCreateSchema),
  CategoryController.handleCreateCategory
);
router.put(
  "/update/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.CATEGORIES_MANAGE),
  uploadMutationLimiter,
  upload.single("image"),
  validate(categoryUpdateSchema),
  CategoryController.handleUpdateCategory
);
router.delete(
  "/delete/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.CATEGORIES_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  CategoryController.handleDeleteCategory
);

module.exports = router;
