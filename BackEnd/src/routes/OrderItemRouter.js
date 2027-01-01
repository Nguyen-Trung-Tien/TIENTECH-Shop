const express = require("express");
const router = express.Router();
const OrderItemController = require("../controllers/OrderItemController");
const {
  authenticateToken,
  authorizeRole,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { idempotencyGuard } = require("../middleware/idempotencyMiddleware");
const {
  createOrderItemSchema,
  updateOrderItemSchema,
  orderItemReturnRequestSchema,
  idParamSchema,
  orderItemProcessReturnSchema,
} = require("../utils/zodSchemas");

router.get(
  "/get-order-item",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_READ),
  OrderItemController.handleGetAllOrderItems
);
router.get(
  "/order-item/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_READ),
  OrderItemController.handleGetOrderItemById
);
router.post(
  "/create-new-order-item",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  validate(createOrderItemSchema),
  OrderItemController.handleCreateOrderItem
);
router.put(
  "/update-order-item/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  validate(updateOrderItemSchema),
  OrderItemController.handleUpdateOrderItem
);
router.delete(
  "/delete-order-item/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_DELETE),
  validate(idParamSchema),
  OrderItemController.handleDeleteOrderItem
);

router.put(
  "/request/:id/request-return",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  validate(orderItemReturnRequestSchema),
  OrderItemController.handleRequestReturn
);
router.put(
  "/request/:id/cancel-return",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  validate(idParamSchema),
  OrderItemController.handleCancelReturnRequest
);
router.put(
  "/process/:id/process-return",
  authenticateToken,
  authorizePermission(PERMISSIONS.ORDERS_UPDATE),
  idempotencyGuard({ required: false }),
  validate(orderItemProcessReturnSchema),
  OrderItemController.handleProcessReturn
);

module.exports = router;
