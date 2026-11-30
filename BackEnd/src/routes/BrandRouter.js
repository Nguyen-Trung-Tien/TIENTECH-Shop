const express = require("express");
const router = express.Router();
const BrandController = require("../controllers/BrandController");
const upload = require("./multer");
const {
  authenticateToken,
  authorizeRole,
} = require("../middleware/authMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { brandCreateSchema, brandUpdateSchema, idParamSchema } = require("../utils/zodSchemas");

router.get("/get-all", BrandController.handleGetAllBrands);
router.get("/get-by-id/:id", BrandController.handleGetBrandById);
router.get("/get-by-slug/:slug", BrandController.handleGetBrandBySlug);

router.post(
  "/create",
  authenticateToken,
  authorizeRole(["admin"]),
  upload.single("image"),
  validate(brandCreateSchema),
  BrandController.handleCreateBrand
);

router.put(
  "/update/:id",
  authenticateToken,
  authorizeRole(["admin"]),
  upload.single("image"),
  validate(brandUpdateSchema),
  BrandController.handleUpdateBrand
);

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizeRole(["admin"]),
  validate(idParamSchema),
  BrandController.handleDeleteBrand
);

module.exports = router;
