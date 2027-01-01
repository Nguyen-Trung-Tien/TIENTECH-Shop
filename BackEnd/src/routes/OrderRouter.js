const express = require("express");
const router = express.Router();
const OrderController = require("../controllers/OrderController");
const {
  authenticateToken,
  authorizeRoles,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const {
  checkResourceOwnership,
  checkParamUserOwnership,
} = require("../middleware/ownershipMiddleware");
const { orderActionLimiter } = require("../middleware/rateLimiter");
const { idempotencyGuard } = require("../middleware/idempotencyMiddleware");

const { validate } = require("../middleware/zodMiddleware");
const {
  orderSchema,
  trackOrderSchema,
  changePaymentMethodSchema,
  updateOrderStatusSchema,
  bulkUpdateOrderStatusSchema,
  updateOrderPaymentStatusSchema,
  returnRequestSchema,
  returnActionSchema,
  idParamSchema,
} = require("../utils/zodSchemas");

router.get(
  "/get-all-orders",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_READ),
  OrderController.handleGetAllOrders
);
router.get(
  "/get-order/:id",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  validate(idParamSchema),
  checkResourceOwnership("Order", "id", "userId", { bypassPermission: PERMISSIONS.ORDERS_READ }),
  OrderController.handleGetOrderById
);
router.get(
  "/user/:userId",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  checkParamUserOwnership("userId", { bypassPermission: PERMISSIONS.ORDERS_READ }),
  OrderController.handleGetOrdersByUserId
);
router.post(
  "/create-new-order",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  orderActionLimiter,
  idempotencyGuard({ required: true }),
  validate(orderSchema),
  OrderController.handleCreateOrder
);
router.put(
  "/bulk-update-status",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  orderActionLimiter,
  idempotencyGuard({ required: false, ttlSeconds: 300 }),
  validate(bulkUpdateOrderStatusSchema),
  OrderController.handleBulkUpdateOrderStatus
);
router.put(
  "/update-status-order/:id/status",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  validate(updateOrderStatusSchema),
  checkResourceOwnership("Order", "id", "userId", { bypassPermission: PERMISSIONS.ORDERS_UPDATE }),
  OrderController.handleUpdateOrderStatus
);
router.delete(
  "/delete-order/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_DELETE),
  validate(idParamSchema),
  OrderController.handleDeleteOrder
);
router.put(
  "/update-payment-status/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  idempotencyGuard({ required: false }),
  validate(updateOrderPaymentStatusSchema),
  OrderController.handleUpdatePaymentStatus
);
router.get(
  "/active/:userId",
  authenticateToken,
  authorizeRoles("admin", "customer"),
  checkParamUserOwnership("userId", { bypassPermission: PERMISSIONS.ORDERS_READ }),
  OrderController.getActiveOrdersByUserId
);

router.post(
  "/return-request",
  authenticateToken,
  authorizeRoles("customer", "admin"),
  orderActionLimiter,
  idempotencyGuard({ required: true }),
  validate(returnRequestSchema),
  OrderController.handleRequestReturn
);

router.post(
  "/return-action",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  idempotencyGuard({ required: false }),
  validate(returnActionSchema),
  OrderController.handleReturnAction
);

router.put(
  ["/change-payment-method/:id", "/update-payment-method/:id"],
  authenticateToken,
  authorizeRoles("admin", "customer"),
  orderActionLimiter,
  validate(changePaymentMethodSchema),
  checkResourceOwnership("Order", "id", "userId", { bypassPermission: PERMISSIONS.ORDERS_UPDATE }),
  OrderController.handleChangePaymentMethod
);

router.post(
  "/track",
  orderActionLimiter,
  validate(trackOrderSchema),
  OrderController.handleTrackOrder
);

module.exports = router;
