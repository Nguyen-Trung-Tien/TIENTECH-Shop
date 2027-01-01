const express = require("express");
const router = express.Router();
const PaymentController = require("../controllers/PaymentController");
const {
  authenticateToken,
  authorizeRole,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { paymentActionLimiter } = require("../middleware/rateLimiter");
const { idempotencyGuard } = require("../middleware/idempotencyMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const {
  createPaymentSchema,
  updatePaymentSchema,
  completePaymentSchema,
  refundPaymentSchema,
  orderSchema,
  paypalCaptureSchema,
  idParamSchema,
} = require("../utils/zodSchemas");

router.get(
  "/get-all-payment",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_READ),
  PaymentController.handleGetAllPayments
);
router.get(
  "/get-payment-summary",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_READ),
  PaymentController.handleGetPaymentSummary
);
router.get(
  "/get-payment/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_READ),
  PaymentController.handleGetPaymentById
);
router.post(
  "/create-payment/",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  paymentActionLimiter,
  idempotencyGuard({ required: true }),
  validate(createPaymentSchema),
  PaymentController.handleCreatePayment
);
router.delete(
  "/delete-payment/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_MANAGE),
  validate(idParamSchema),
  PaymentController.handleDeletePayment
);
router.put(
  "/update-payment/:orderId",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_MANAGE),
  validate(updatePaymentSchema),
  PaymentController.handleUpdatePayment
);
router.put(
  "/payment-complete/:id/complete",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_MANAGE),
  paymentActionLimiter,
  idempotencyGuard({ required: false }),
  validate(completePaymentSchema),
  PaymentController.handleCompletePayment
);
router.put(
  "/payment-refund/:id/refund",
  authenticateToken,
  authorizePermission(PERMISSIONS.PAYMENTS_MANAGE),
  paymentActionLimiter,
  idempotencyGuard({ required: false }),
  validate(refundPaymentSchema),
  PaymentController.handleRefundPayment
);
router.post(
  "/paypal/create-order",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  paymentActionLimiter,
  idempotencyGuard({ required: true }),
  validate(orderSchema),
  PaymentController.handleCreatePaypalOrder
);
router.post(
  "/paypal/capture-order",
  authenticateToken,
  authorizeRole(["admin", "customer"]),
  paymentActionLimiter,
  idempotencyGuard({ required: true }),
  validate(paypalCaptureSchema),
  PaymentController.handleCapturePaypalOrder
);

module.exports = router;
