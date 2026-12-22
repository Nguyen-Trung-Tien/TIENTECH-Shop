const express = require("express");
const { z } = require("zod");
const router = express.Router();
const InvoiceController = require("../controllers/InvoiceController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");

const requestInvoiceSchema = z.object({
  body: z.object({
    orderId: z.coerce.number().int().positive(),
    companyName: z.string().trim().min(2).max(255),
    taxCode: z.string().trim().min(8).max(50),
    companyAddress: z.string().trim().min(5).max(500),
    invoiceEmail: z.string().trim().email().max(255),
  }),
});

const issueInvoiceSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    status: z.enum(["issued", "rejected"]),
    invoiceUrl: z.string().trim().url().max(500).nullish(),
    rejectReason: z.string().trim().max(255).nullish(),
  }),
});

router.post(
  "/request",
  authenticateToken,
  validate(requestInvoiceSchema),
  InvoiceController.handleRequestInvoice,
);
router.get("/my", authenticateToken, InvoiceController.handleListMyInvoices);
router.get("/order/:orderId", authenticateToken, InvoiceController.handleGetInvoiceByOrder);
router.get(
  "/admin/all",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVOICES_READ),
  InvoiceController.handleListAdminInvoices,
);
const deleteInvoiceSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

router.put(
  "/admin/:id/issue",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVOICES_MANAGE),
  adminMutationLimiter,
  validate(issueInvoiceSchema),
  InvoiceController.handleIssueInvoice,
);
router.delete(
  "/admin/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.INVOICES_MANAGE),
  adminMutationLimiter,
  validate(deleteInvoiceSchema),
  InvoiceController.handleDeleteInvoice,
);

module.exports = router;
