const db = require("../../models");
const { Op } = require("sequelize");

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
  const where = { status: "published" };

  if (category && category !== "all") {
    where.category = String(category).trim();
  }
  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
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

const getArticleBySlug = async (slug) => {
  const article = await db.Article.findOne({
    where: { slug: String(slug || "").trim(), status: "published" },
    include: [
      { model: db.User, as: "author", attributes: ["id", "username", "avatar"] },
    ],
  });
  if (!article) {
    return { errCode: 1, statusCode: 404, errMessage: "ARTICLE_NOT_FOUND" };
  }
  await article.increment("viewCount", { by: 1 });
  return { errCode: 0, data: article };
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

  return { errCode: 0, data: article };
};

const deleteArticle = async (id) => {
  const article = await db.Article.findByPk(id);
  if (!article) {
    return { errCode: 1, statusCode: 404, errMessage: "ARTICLE_NOT_FOUND" };
  }
  await article.destroy();
  return { errCode: 0, data: { id: article.id } };
};

module.exports = {
  listPublicArticles,
  getArticleBySlug,
  listAdminArticles,
  createArticle,
  updateArticle,
  deleteArticle,
};
