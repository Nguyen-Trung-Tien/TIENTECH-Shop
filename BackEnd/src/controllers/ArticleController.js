const ArticleService = require("../services/content/ArticleService");
const { handleResponse, handleError } = require("../utils/controllerHelper");

const handleListPublicArticles = async (req, res) => {
  try {
    const result = await ArticleService.listPublicArticles(req.query);
    return handleResponse(res, result);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleListPublicArticles");
  }
};

const handleGetArticleBySlug = async (req, res) => {
  try {
    const result = await ArticleService.getArticleBySlug(req.params.slug);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleGetArticleBySlug");
  }
};

const handleListAdminArticles = async (req, res) => {
  try {
    const result = await ArticleService.listAdminArticles(req.query);
    return handleResponse(res, result);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleListAdminArticles");
  }
};

const handleCreateArticle = async (req, res) => {
  try {
    const result = await ArticleService.createArticle(req.body, req.user?.id);
    return handleResponse(res, result, result.statusCode || 201);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleCreateArticle");
  }
};

const handleUpdateArticle = async (req, res) => {
  try {
    const result = await ArticleService.updateArticle(req.params.id, req.body);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleUpdateArticle");
  }
};

const handleDeleteArticle = async (req, res) => {
  try {
    const result = await ArticleService.deleteArticle(req.params.id);
    return handleResponse(res, result, result.statusCode || 200);
  } catch (error) {
    return handleError(res, error, "ArticleController.handleDeleteArticle");
  }
};

module.exports = {
  handleListPublicArticles,
  handleGetArticleBySlug,
  handleListAdminArticles,
  handleCreateArticle,
  handleUpdateArticle,
  handleDeleteArticle,
};
