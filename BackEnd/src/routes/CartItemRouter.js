const express = require("express");
const router = express.Router();
const CartItemController = require("../controllers/CartItemController");
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");
const { cartMutationLimiter } = require("../middleware/rateLimiter");

const { validate } = require("../middleware/zodMiddleware");
const { cartItemSchema, updateCartItemSchema, idParamSchema } = require("../utils/zodSchemas");

router.get(
  "/get-all-cartItem",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  CartItemController.getAllCartItems
);
router.get(
  "/get-cartItem/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  validate(idParamSchema),
  CartItemController.getCartItemById
);
router.post(
  "/create-cartItem/",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(cartItemSchema),
  CartItemController.createCartItem
);
router.put(
  "/update-cartItem/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(updateCartItemSchema),
  CartItemController.updateCartItem
);
router.delete(
  "/delete-cartItem/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  cartMutationLimiter,
  validate(idParamSchema),
  CartItemController.deleteCartItem
);

module.exports = router;
