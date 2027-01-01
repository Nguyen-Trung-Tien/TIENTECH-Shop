const express = require("express");
const router = express.Router();
const ProductVariantController = require("../controllers/ProductVariantController");
const {
  authenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { variantCreateSchema, variantUpdateSchema, idParamSchema } = require("../utils/zodSchemas");

router.get(
  "/product/:productId",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_READ),
  ProductVariantController.handleGetByProduct
);
router.post(
  "/create",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  validate(variantCreateSchema),
  ProductVariantController.handleCreate
);
router.put(
  "/update/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  validate(variantUpdateSchema),
  ProductVariantController.handleUpdate
);
router.delete(
  "/delete/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PRODUCTS_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  ProductVariantController.handleDelete
);

module.exports = router;
