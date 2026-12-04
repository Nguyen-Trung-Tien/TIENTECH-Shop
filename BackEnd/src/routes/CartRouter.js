const express = require("express");
const router = express.Router();
const CartController = require("../controllers/CartController");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const { checkResourceOwnership } = require("../middleware/ownershipMiddleware");
const { cartMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");
const { createCartSchema, updateCartSchema, validateCartSchema, idParamSchema } = require("../utils/zodSchemas");

router.get(
  "/get-all-cart",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  CartController.getAllCarts
);
router.get(
  "/get-cart/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  validate(idParamSchema),
  checkResourceOwnership("Cart", "id", "userId"),
  CartController.getCartById
);
router.post(
  "/create-cart",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(createCartSchema),
  CartController.createCart
);
router.put(
  "/update-cart/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(updateCartSchema),
  checkResourceOwnership("Cart", "id", "userId"),
  CartController.updateCart
);
router.delete(
  "/delete-cart/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(idParamSchema),
  checkResourceOwnership("Cart", "id", "userId"),
  CartController.deleteCart
);

router.post(
  "/validate",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(validateCartSchema),
  CartController.handleValidateCart
);

module.exports = router;
