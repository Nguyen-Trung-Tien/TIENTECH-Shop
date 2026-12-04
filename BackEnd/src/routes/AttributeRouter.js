const express = require("express");
const { z } = require("zod");
const router = express.Router();
const AttributeController = require("../controllers/AttributeController");
const { validate } = require("../middleware/zodMiddleware");

const attributeCodeParamSchema = z.object({
  params: z.object({
    code: z.string().trim().min(1).max(64),
  }),
});

router.get("/get-all", AttributeController.handleGetAllAttributes);

router.get(
  "/get-by-code/:code",
  validate(attributeCodeParamSchema),
  AttributeController.handleGetAttributeByCode,
);

module.exports = router;
