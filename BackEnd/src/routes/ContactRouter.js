const express = require("express");
const router = express.Router();
const ContactController = require("../controllers/ContactController");
const {
  authenticateToken,
  authorizePermission,
  optionalAuthenticateToken,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { validate } = require("../middleware/zodMiddleware");
const {
  contactSchema,
  updateContactTicketSchema,
  resolveAccountTicketSchema,
  bulkDeleteTicketsSchema,
  updateUserTicketSchema,
  idParamSchema,
} = require("../utils/zodSchemas");
const { sensitiveActionLimiter, emailTargetLimiter } = require("../middleware/rateLimiter");

router.post(
  "/",
  sensitiveActionLimiter,
  emailTargetLimiter,
  optionalAuthenticateToken,
  validate(contactSchema),
  ContactController.handleSubmitContact,
);

router.get(
  "/account-support/status",
  sensitiveActionLimiter,
  ContactController.handleGetAccountSupportStatus,
);

router.get(
  "/my-tickets",
  authenticateToken,
  ContactController.handleGetMyTickets,
);

router.patch(
  "/my-tickets/:id",
  authenticateToken,
  validate(updateUserTicketSchema),
  ContactController.handleUpdateUserTicket,
);

router.delete(
  "/my-tickets/:id",
  authenticateToken,
  validate(idParamSchema),
  ContactController.handleDeleteUserTicket,
);

router.get(
  "/admin/tickets",
  authenticateToken,
  authorizePermission(PERMISSIONS.TICKETS_MANAGE),
  ContactController.handleGetAllTickets,
);

router.patch(
  "/admin/tickets/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.TICKETS_MANAGE),
  validate(updateContactTicketSchema),
  ContactController.handleUpdateTicket,
);

router.post(
  "/admin/tickets/:id/resolve-account",
  authenticateToken,
  authorizePermission(PERMISSIONS.USERS_MANAGE),
  validate(resolveAccountTicketSchema),
  ContactController.handleResolveAccountTicket,
);

router.delete(
  "/admin/tickets/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.TICKETS_MANAGE),
  validate(idParamSchema),
  ContactController.handleDeleteTicket,
);

router.post(
  "/admin/tickets/bulk-delete",
  authenticateToken,
  authorizePermission(PERMISSIONS.TICKETS_MANAGE),
  validate(bulkDeleteTicketsSchema),
  ContactController.handleBulkDeleteTickets,
);

module.exports = router;
