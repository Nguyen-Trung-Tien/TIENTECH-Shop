const express = require("express");
const router = express.Router();
const VoucherController = require("../controllers/VoucherController");
const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");

const { validate } = require("../middleware/zodMiddleware");
const { voucherSchema, updateVoucherSchema, checkVoucherSchema, idParamSchema } = require("../utils/zodSchemas");
const { voucherCheckLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");

// PUBLIC
router.get("/active", optionalAuthenticateToken, VoucherController.handleGetActiveVouchers);
router.post(
  "/check", 
  optionalAuthenticateToken, 
  voucherCheckLimiter,
  validate(checkVoucherSchema), 
  VoucherController.handleCheckVoucher
);

// ADMIN ONLY
router.get(
  "/get-all",
  authenticateToken,
  authorizePermission(PERMISSIONS.VOUCHERS_READ),
  VoucherController.handleGetAllVouchers
);

router.post(
  "/create",
  authenticateToken,
  authorizePermission(PERMISSIONS.VOUCHERS_MANAGE),
  adminMutationLimiter,
  validate(voucherSchema),
  VoucherController.handleCreateVoucher
);

router.put(
  "/update/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.VOUCHERS_MANAGE),
  adminMutationLimiter,
  validate(updateVoucherSchema),
  VoucherController.handleUpdateVoucher
);

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.VOUCHERS_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  VoucherController.handleDeleteVoucher
);

module.exports = router;
