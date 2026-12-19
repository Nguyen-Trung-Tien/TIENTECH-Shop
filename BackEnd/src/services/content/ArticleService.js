const db = require("../../models");
const { Op } = require("sequelize");
const {
  getOrSetCache,
  deleteCacheByPattern,
  incrHashCounter,
  flushHashCounters,
} = require("../../config/redis");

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
    return found ? found.toJSON() : null;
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
  const article = await db.Article.create({
    title,
    slug,
    summary: payload.summary || null,
    content: payload.content,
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

  await article.update({
    title: payload.title !== undefined ? String(payload.title).trim() : article.title,
    slug: nextSlug,
    summary: payload.summary !== undefined ? payload.summary : article.summary,
    content: payload.content !== undefined ? payload.content : article.content,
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

module.exports = {
  listPublicArticles,
  getArticleBySlug,
  flushArticleViewCounts,
  listAdminArticles,
  createArticle,
  updateArticle,
  deleteArticle,
};
