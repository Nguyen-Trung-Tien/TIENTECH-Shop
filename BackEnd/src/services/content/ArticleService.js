const db = require("../../models");
const { Op } = require("sequelize");
const {
  getOrSetCache,
  deleteCacheByPattern,
  incrHashCounter,
  flushHashCounters,
} = require("../../config/redis");
const MediaService = require("../common/MediaService");
const { generateContentWithFallback } = require("../../config/gemini");

const ARTICLE_CACHE_PREFIX = "articles:public:";
const ARTICLE_VIEWS_HASH = "metrics:article_views";

const clearArticleCache = async () => {
  await deleteCacheByPattern(`${ARTICLE_CACHE_PREFIX}*`);
};

const toSlug = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const listPublicArticles = async ({ page = 1, limit = 12, category, search } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const normalizedCategory = category && category !== "all" ? String(category).trim() : "all";
  const normalizedSearch = search && String(search).trim() ? String(search).trim().toLowerCase() : "";

  const fetchList = async () => {
    const where = { status: "published" };

    if (normalizedCategory !== "all") {
      where.category = normalizedCategory;
    }
    if (normalizedSearch) {
      const q = `%${normalizedSearch}%`;
      where[Op.or] = [{ title: { [Op.like]: q } }, { summary: { [Op.like]: q } }];
    }

    const { rows, count } = await db.Article.findAndCountAll({
      where,
      attributes: [
        "id",
        "title",
        "slug",
        "summary",
        "thumbnail",
        "category",
        "tags",
        "publishedAt",
        "viewCount",
        "createdAt",
      ],
      include: [
        { model: db.User, as: "author", attributes: ["id", "username", "avatar"] },
      ],
      order: [
        ["publishedAt", "DESC"],
        ["createdAt", "DESC"],
      ],
      offset: (safePage - 1) * safeLimit,
      limit: safeLimit,
    });

    return {
      errCode: 0,
      data: {
        items: rows,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total: count,
          totalPages: Math.ceil(count / safeLimit),
        },
      },
    };
  };

  if (normalizedSearch) {
    return fetchList();
  }

  const cacheKey = `${ARTICLE_CACHE_PREFIX}list:${safePage}:${safeLimit}:${normalizedCategory}`;
  return getOrSetCache(cacheKey, 120, fetchList);
};

const getArticleBySlug = async (slug) => {
  const cleanSlug = String(slug || "").trim();
  const cacheKey = `${ARTICLE_CACHE_PREFIX}slug:${cleanSlug}`;
  const article = await getOrSetCache(cacheKey, 300, async () => {
    const found = await db.Article.findOne({
      where: { slug: cleanSlug, status: "published" },
      include: [
        { model: db.User, as: "author", attributes: ["id", "username", "avatar"] },
      ],
    });
    if (!found) return null;
    const plain = found.toJSON();
    let relatedArticles = [];
    try {
      const sameCategory = await db.Article.findAll({
        where: {
          status: "published",
          id: { [Op.ne]: plain.id },
          ...(plain.category ? { category: plain.category } : {}),
        },
        attributes: ["id", "title", "slug", "summary", "thumbnail", "category", "publishedAt", "viewCount"],
        order: [["publishedAt", "DESC"]],
        limit: 3,
      });
      relatedArticles = sameCategory.map((r) => (typeof r.toJSON === "function" ? r.toJSON() : r));
      if (relatedArticles.length < 3) {
        const excludeIds = [plain.id, ...relatedArticles.map((r) => r.id)];
        const extra = await db.Article.findAll({
          where: {
            status: "published",
            id: { [Op.notIn]: excludeIds },
          },
          attributes: ["id", "title", "slug", "summary", "thumbnail", "category", "publishedAt", "viewCount"],
          order: [["publishedAt", "DESC"]],
          limit: 3 - relatedArticles.length,
        });
        relatedArticles = [
          ...relatedArticles,
          ...extra.map((r) => (typeof r.toJSON === "function" ? r.toJSON() : r)),
        ];
      }
    } catch {
      relatedArticles = [];
    }
    return { ...plain, relatedArticles };
  });

  if (!article) {
    return { errCode: 1, statusCode: 404, errMessage: "ARTICLE_NOT_FOUND" };
  }

  // Buffer view counts in Redis to avoid write-amplification / hot row locks
  const buffered = await incrHashCounter(ARTICLE_VIEWS_HASH, article.id, 1);
  if (!buffered) {
    db.Article.increment("viewCount", { by: 1, where: { id: article.id } }).catch(() => {});
  }

  return { errCode: 0, data: article };
};

const flushArticleViewCounts = async () => {
  const deltas = await flushHashCounters(ARTICLE_VIEWS_HASH);
  const entries = Object.entries(deltas);
  if (entries.length === 0) return 0;

  await Promise.allSettled(
    entries.map(([id, inc]) =>
      db.Article.increment("viewCount", { by: inc, where: { id: Number(id) } }),
    ),
  );
  return entries.length;
};

const listAdminArticles = async ({ page = 1, limit = 20, status, category, search } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const where = {};

  if (status && status !== "all") where.status = status;
  if (category && category !== "all") where.category = category;
  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    where[Op.or] = [{ title: { [Op.like]: q } }, { slug: { [Op.like]: q } }];
  }

  const { rows, count } = await db.Article.findAndCountAll({
    where,
    include: [
      { model: db.User, as: "author", attributes: ["id", "username"] },
    ],
    order: [["updatedAt", "DESC"]],
    offset: (safePage - 1) * safeLimit,
    limit: safeLimit,
  });

  return {
    errCode: 0,
    data: {
      items: rows,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count,
        totalPages: Math.ceil(count / safeLimit),
      },
    },
  };
};

const createArticle = async (payload, authorId) => {
  const title = String(payload.title || "").trim();
  const slug = toSlug(payload.slug || title);
  if (!title || !slug || !payload.content) {
    return { errCode: 1, statusCode: 400, errMessage: "VALIDATION_ERROR" };
  }

  const existing = await db.Article.findOne({ where: { slug }, paranoid: false });
  if (existing) {
    return { errCode: 1, statusCode: 409, errMessage: "ARTICLE_SLUG_EXISTS" };
  }

  const status = payload.status === "published" ? "published" : "draft";
  const { sanitizeHtmlServer } = require("../../utils/htmlSanitizer");
  const safeContent = typeof payload.content === "string" ? sanitizeHtmlServer(payload.content) : payload.content;

  const article = await db.Article.create({
    title,
    slug,
    summary: payload.summary || null,
    content: safeContent,
    thumbnail: payload.thumbnail || null,
    category: payload.category || "news",
    tags: Array.isArray(payload.tags) ? payload.tags : null,
    authorId: authorId || null,
    status,
    publishedAt: status === "published" ? new Date() : null,
    metaTitle: payload.metaTitle || null,
    metaDescription: payload.metaDescription || null,
  });

  await clearArticleCache();
  return { errCode: 0, statusCode: 201, data: article };
};

const updateArticle = async (id, payload) => {
  const article = await db.Article.findByPk(id);
  if (!article) {
    return { errCode: 1, statusCode: 404, errMessage: "ARTICLE_NOT_FOUND" };
  }

  const nextSlug = payload.slug ? toSlug(payload.slug) : article.slug;
  if (nextSlug !== article.slug) {
    const duplicate = await db.Article.findOne({
      where: { slug: nextSlug, id: { [Op.ne]: article.id } },
      paranoid: false,
    });
    if (duplicate) {
      return { errCode: 1, statusCode: 409, errMessage: "ARTICLE_SLUG_EXISTS" };
    }
  }

  const nextStatus = payload.status || article.status;
  const nextPublishedAt =
    nextStatus === "published" && !article.publishedAt ? new Date() : article.publishedAt;

  const { sanitizeHtmlServer } = require("../../utils/htmlSanitizer");
  const safeUpdatedContent =
    payload.content !== undefined
      ? (typeof payload.content === "string" ? sanitizeHtmlServer(payload.content) : payload.content)
      : article.content;

  await article.update({
    title: payload.title !== undefined ? String(payload.title).trim() : article.title,
    slug: nextSlug,
    summary: payload.summary !== undefined ? payload.summary : article.summary,
    content: safeUpdatedContent,
    thumbnail: payload.thumbnail !== undefined ? payload.thumbnail : article.thumbnail,
    category: payload.category !== undefined ? payload.category : article.category,
    tags: payload.tags !== undefined ? payload.tags : article.tags,
    status: nextStatus,
    publishedAt: nextPublishedAt,
    metaTitle: payload.metaTitle !== undefined ? payload.metaTitle : article.metaTitle,
    metaDescription:
      payload.metaDescription !== undefined ? payload.metaDescription : article.metaDescription,
  });

  await clearArticleCache();
  return { errCode: 0, data: article };
};

const deleteArticle = async (id) => {
  const article = await db.Article.findByPk(id);
  if (!article) {
    return { errCode: 1, statusCode: 404, errMessage: "ARTICLE_NOT_FOUND" };
  }
  await article.destroy();
  await clearArticleCache();
  return { errCode: 0, data: { id: article.id } };
};

const getAdminArticleOverview = async () => {
  const [totalCount, publishedCount, draftCount, viewsSum] = await Promise.all([
    db.Article.count(),
    db.Article.count({ where: { status: "published" } }),
    db.Article.count({ where: { status: "draft" } }),
    db.Article.sum("viewCount"),
  ]);

  return {
    errCode: 0,
    data: {
      totalCount: Number(totalCount || 0),
      publishedCount: Number(publishedCount || 0),
      draftCount: Number(draftCount || 0),
      totalViews: Number(viewsSum || 0),
    },
  };
};

const uploadArticleImage = async (file) => {
  if (!file || !file.buffer) {
    return { errCode: 1, statusCode: 400, errMessage: "IMAGE_FILE_REQUIRED" };
  }
  const uploaded = await MediaService.uploadValidatedImage(file, "articles");
  if (uploaded.errCode !== 0) {
    return {
      errCode: uploaded.errCode,
      statusCode: 400,
      errMessage: "INVALID_IMAGE_FILE",
    };
  }
  return {
    errCode: 0,
    statusCode: 201,
    data: {
      url: uploaded.data.imageUrl,
      publicId: uploaded.data.publicId,
    },
  };
};

const parseAiJsonPayload = (rawText) => {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
};

const generateAiArticleAssist = async ({ mode, title, category = "news", content = "" }) => {
  const cleanTitle = String(title || "").trim();
  const cleanContent = String(content || "").trim();

  const prompt =
    mode === "outline"
      ? [
          "Bạn là biên tập viên công nghệ cao cấp tại TIENTECH Shop (cửa hàng Laptop, PC, Linh kiện công nghệ tại Việt Nam).",
          `Hãy viết một dàn ý bài viết chi tiết bằng tiếng Việt theo định dạng Markdown cho tiêu đề: "${cleanTitle}" (Chuyên mục: ${category}).`,
          "Yêu cầu trả về JSON thuần (không bọc markdown) với đúng 3 trường:",
          '- "content": Chuỗi Markdown gồm 4-5 mục chính dùng heading ## và ###, có gạch đầu dòng (- ) và phần kết luận gợi ý sản phẩm/Build PC.',
          '- "summary": Tóm tắt ngắn hấp dẫn 1-2 câu (tối đa 240 ký tự).',
          '- "tags": Mảng 3-5 tag ngắn không dấu # (ví dụ: ["laptop-gaming", "rtx-4060", "tu-van"]).',
        ].join("\n")
      : [
          "Bạn là chuyên gia SEO nội dung công nghệ tại TIENTECH Shop.",
          `Tiêu đề bài viết: "${cleanTitle}"`,
          `Nội dung bài viết (trích đoạn): "${cleanContent.slice(0, 3500)}"`,
          "Hãy tạo dữ liệu SEO chuẩn Google tiếng Việt và trả về JSON thuần với đúng 4 trường:",
          '- "summary": Tóm tắt hấp dẫn 1-2 câu (tối đa 260 ký tự).',
          '- "metaTitle": Tiêu đề SEO tối ưu CTR (tối đa 60 ký tự).',
          '- "metaDescription": Mô tả SEO chuẩn Google (120-158 ký tự).',
          '- "tags": Mảng 3-5 tag ngắn liên quan.',
        ].join("\n");

  try {
    const response = await generateContentWithFallback(prompt, {
      generationConfig: {
        temperature: 0.6,
        responseMimeType: "application/json",
      },
    });
    const parsed = parseAiJsonPayload(response?.text || response?.response?.text?.());
    if (!parsed || typeof parsed !== "object") {
      return { errCode: 1, statusCode: 502, errMessage: "AI_INVALID_RESPONSE" };
    }

    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];

    if (mode === "outline") {
      return {
        errCode: 0,
        data: {
          content: String(parsed.content || "").trim(),
          summary: String(parsed.summary || "").trim().slice(0, 500),
          tags,
        },
      };
    }

    return {
      errCode: 0,
      data: {
        summary: String(parsed.summary || "").trim().slice(0, 500),
        metaTitle: String(parsed.metaTitle || cleanTitle).trim().slice(0, 255),
        metaDescription: String(parsed.metaDescription || "").trim().slice(0, 500),
        tags,
      },
    };
  } catch (err) {
    if (err?.status === 503 || err?.code === "AI_SERVICE_UNAVAILABLE") {
      return { errCode: 1, statusCode: 503, errMessage: "AI_SERVICE_UNAVAILABLE" };
    }
    return { errCode: 1, statusCode: 502, errMessage: "AI_GENERATION_FAILED" };
  }
};

module.exports = {
  listPublicArticles,
  getArticleBySlug,
  flushArticleViewCounts,
  listAdminArticles,
  getAdminArticleOverview,
  uploadArticleImage,
  generateAiArticleAssist,
  createArticle,
  updateArticle,
  deleteArticle,
};
