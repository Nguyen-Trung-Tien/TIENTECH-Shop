const express = require("express");
const { z } = require("zod");
const router = express.Router();
const WarrantyController = require("../controllers/WarrantyController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const { generalLimiter, adminMutationLimiter } = require("../middleware/rateLimiter");

const registerWarrantySchema = z.object({
  body: z.object({
    orderItemId: z.coerce.number().int().positive("Mã sản phẩm đơn hàng không hợp lệ."),
    serialOrImei: z.string().trim().min(4, "Mã IMEI / Serial tối thiểu 4 ký tự.").max(120),
    warrantyMonths: z.coerce.number().int().min(1).max(60).optional(),
  }),
});

const updateWarrantySchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    status: z.enum(["active", "expired", "in_repair", "replaced", "void"]).optional(),
    note: z.string().trim().min(2, "Vui lòng nhập ghi chú xử lý.").max(500),
    replacementSerial: z.string().trim().max(120).optional().nullable(),
  }),
});

const customerClaimSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    note: z.string().trim().min(5, "Vui lòng mô tả tình trạng lỗi tối thiểu 5 ký tự.").max(500),
    issueImages: z.array(z.string().trim().url()).max(5).optional(),
  }),
});

router.get("/lookup/:serial", generalLimiter, WarrantyController.handleLookupWarranty);
router.get("/my-warranties", authenticateToken, WarrantyController.handleGetMyWarranties);
router.post("/:id/request-claim", authenticateToken, generalLimiter, validate(customerClaimSchema), WarrantyController.handleRequestWarrantyClaim);
router.get("/admin/all", authenticateToken, authorizePermission(PERMISSIONS.WARRANTY_READ), WarrantyController.handleGetAllWarranties);
router.post("/register", authenticateToken, authorizePermission(PERMISSIONS.WARRANTY_MANAGE), adminMutationLimiter, validate(registerWarrantySchema), WarrantyController.handleRegisterWarranty);
const deleteWarrantySchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

router.put("/:id/claim", authenticateToken, authorizePermission(PERMISSIONS.WARRANTY_MANAGE), adminMutationLimiter, validate(updateWarrantySchema), WarrantyController.handleUpdateWarrantyClaim);
router.delete("/admin/:id", authenticateToken, authorizePermission(PERMISSIONS.WARRANTY_MANAGE), adminMutationLimiter, validate(deleteWarrantySchema), WarrantyController.handleDeleteWarranty);

module.exports = router;
