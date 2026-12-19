const express = require("express");
const { z } = require("zod");
const router = express.Router();
const AttributeController = require("../controllers/AttributeController");
const { authenticateToken, authorizeRole } = require("../middleware/authMiddleware");
const { adminMutationLimiter } = require("../middleware/rateLimiter");
const { validate } = require("../middleware/zodMiddleware");

const attributeCodeParamSchema = z.object({
  params: z.object({
    code: z.string().trim().min(1).max(64),
  }),
});

const createAttributeSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(100),
    code: z.string().trim().min(1).max(64).optional(),
    values: z.array(z.string().trim().min(1).max(120)).optional(),
  }),
});

const updateAttributeSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    code: z.string().trim().min(1).max(64).optional(),
  }),
});

const idParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

const addValueSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ value: z.string().trim().min(1).max(120) }),
});

const deleteValueSchema = z.object({
  params: z.object({ valueId: z.coerce.number().int().positive() }),
});

router.get("/get-all", AttributeController.handleGetAllAttributes);

router.get(
  "/get-by-code/:code",
  validate(attributeCodeParamSchema),
  AttributeController.handleGetAttributeByCode,
);

router.post(
  "/create",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(createAttributeSchema),
  AttributeController.handleCreateAttribute,
);

router.put(
  "/update/:id",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(updateAttributeSchema),
  AttributeController.handleUpdateAttribute,
);

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(idParamSchema),
  AttributeController.handleDeleteAttribute,
);

router.post(
  "/:id/values",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(addValueSchema),
  AttributeController.handleAddAttributeValue,
);

router.delete(
  "/values/:valueId",
  authenticateToken,
  authorizeRole(["admin", "root"]),
  adminMutationLimiter,
  validate(deleteValueSchema),
  AttributeController.handleDeleteAttributeValue,
);

module.exports = router;
