const express = require("express");
const { z } = require("zod");
const router = express.Router();
const WarrantyController = require("../controllers/WarrantyController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { generalLimiter } = require("../middleware/rateLimiter");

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
  }),
});

router.get("/lookup/:serial", generalLimiter, WarrantyController.handleLookupWarranty);
router.get("/my-warranties", authenticateToken, WarrantyController.handleGetMyWarranties);
router.get("/admin/all", authenticateToken, authorizeRole(["admin"]), WarrantyController.handleGetAllWarranties);
router.post("/register", authenticateToken, authorizeRole(["admin"]), validate(registerWarrantySchema), WarrantyController.handleRegisterWarranty);
router.put("/:id/claim", authenticateToken, authorizeRole(["admin"]), validate(updateWarrantySchema), WarrantyController.handleUpdateWarrantyClaim);

module.exports = router;
