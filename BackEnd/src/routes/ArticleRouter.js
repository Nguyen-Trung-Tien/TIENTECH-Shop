const express = require("express");
const { z } = require("zod");
const router = express.Router();
const ArticleController = require("../controllers/ArticleController");
const { authenticateToken, authorizePermission } = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { adminMutationLimiter, aiApiLimiter, uploadMutationLimiter } = require("../middleware/rateLimiter");
const { aiQuotaGuard } = require("../middleware/aiQuotaMiddleware");
const { validate } = require("../middleware/zodMiddleware");
const { setPublicCache } = require("../middleware/cacheControlMiddleware");
const upload = require("./multer");

const aiAssistSchema = z.object({
  body: z.object({
    mode: z.enum(["outline", "seo"]),
    title: z.string().trim().min(3).max(255),
    category: z.string().trim().max(100).optional(),
    content: z.string().max(30000).optional(),
  }),
});

const createArticleSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3).max(255),
    slug: z.string().trim().min(2).max(255).optional(),
    summary: z.string().trim().max(1000).optional().nullable(),
    content: z.string().trim().min(10),
    thumbnail: z.string().trim().max(500).optional().nullable(),
    category: z.string().trim().min(2).max(100).optional(),
    tags: z.array(z.string().trim().min(1).max(60)).optional().nullable(),
    status: z.enum(["draft", "published"]).optional(),
    metaTitle: z.string().trim().max(255).optional().nullable(),
    metaDescription: z.string().trim().max(500).optional().nullable(),
  }),
});

const updateArticleSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: createArticleSchema.shape.body.partial(),
});

const idParamSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
});

router.get("/", setPublicCache(120, 300), ArticleController.handleListPublicArticles);
router.get(
  "/admin/overview",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  ArticleController.handleGetAdminOverview,
);
router.get(
  "/admin/all",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  ArticleController.handleListAdminArticles,
);
router.post(
  "/admin/upload-image",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  uploadMutationLimiter,
  upload.single("file"),
  ArticleController.handleUploadArticleImage,
);
router.post(
  "/admin/ai-assist",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  aiApiLimiter,
  aiQuotaGuard(),
  validate(aiAssistSchema),
  ArticleController.handleAiArticleAssist,
);
router.get("/:slug", setPublicCache(120, 300), ArticleController.handleGetArticleBySlug);

router.post(
  "/",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  adminMutationLimiter,
  validate(createArticleSchema),
  ArticleController.handleCreateArticle,
);
router.put(
  "/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  adminMutationLimiter,
  validate(updateArticleSchema),
  ArticleController.handleUpdateArticle,
);
router.delete(
  "/:id",
  authenticateToken,
  authorizePermission(PERMISSIONS.ARTICLES_MANAGE),
  adminMutationLimiter,
  validate(idParamSchema),
  ArticleController.handleDeleteArticle,
);

module.exports = router;
