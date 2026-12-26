const ProductService = require("../services/product/ProductService");
const { hasPermission, PERMISSIONS } = require("../config/rbac");
const CompareService = require("../services/compare/CompareService");
const MediaService = require("../services/common/MediaService");
const ServiceResult = require("../utils/serviceResult");
const { handleError, handleResponse } = require("../utils/controllerHelper");
const { sanitizeProductInput } = require("../utils/productInputParser");

const handleCreateProduct = async (req, res) => {
  try {
    const data = sanitizeProductInput(req.body);
    if (!data.name || String(data.name).trim() === "") {
      return handleResponse(
        res,
        ServiceResult.error("Tên sản phẩm không được để trống", 1, 400)
      );
    }

    const media = await MediaService.prepareProductImages({
      files: req.files,
      fallbackImageUrl: data.image,
      isUpdate: false,
    });
    if (media.errCode !== 0) {
      return handleResponse(res, media);
    }

    const result = await ProductService.createProduct(data, media.data.imageRecords);
    return handleResponse(res, result, 201);
  } catch (e) {
    return handleError(res, e, "handleCreateProduct");
  }
};

const handleGetAllProducts = async (req, res) => {
  try {
    const categoryId = req.query.categoryId;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const isFlashSale =
      req.query.isFlashSale === "true" || req.query.isFlashSale === "1";
    const isAdmin = Boolean(
      req.user && hasPermission(req.user.role, PERMISSIONS.PRODUCTS_READ)
    );

    const result = await ProductService.getAllProducts(
      categoryId,
      page,
      limit,
      isFlashSale,
      isAdmin
    );
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetAllProducts");
  }
};

const handleGetProductById = async (req, res) => {
  try {
    const result = await ProductService.getProductById(req.params.id);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetProductById");
  }
};

const handleUpdateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const data = sanitizeProductInput(req.body);

    const media = await MediaService.prepareProductImages({
      files: req.files,
      isUpdate: true,
    });
    if (media.errCode !== 0) {
      return handleResponse(res, media);
    }
    if (media.data.primaryImageUrl) {
      data.image = media.data.primaryImageUrl;
    }

    const result = await ProductService.updateProduct(id, data, media.data.imageRecords);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleUpdateProduct");
  }
};

const handleDeleteProduct = async (req, res) => {
  try {
    const result = await ProductService.deleteProduct(req.params.id);
    if (result.errCode !== 0 && !result.statusCode) {
      result.statusCode = 404;
    }
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleDeleteProduct");
  }
};

const handleSearchProducts = async (req, res) => {
  try {
    const query = (req.query.q || "").trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const result = await ProductService.searchProducts(query, page, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleSearchProducts");
  }
};

const handleSearchSuggestions = async (req, res) => {
  try {
    const query = req.query.q || "";
    const limit = parseInt(req.query.limit, 10) || 8;
    const result = await ProductService.searchSuggestions(query, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleSearchSuggestions");
  }
};

const handleGetDiscountedProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const result = await ProductService.getDiscountedProducts(page, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetDiscountedProducts");
  }
};

const handleGetFlashSaleProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const result = await ProductService.getFlashSaleProducts(page, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetFlashSaleProducts");
  }
};

const handleFilterProducts = async (req, res) => {
  try {
    const {
      brandId,
      categoryId,
      brand,
      category,
      minPrice,
      maxPrice,
      search,
      q,
      sort,
      ram,
      rom,
      screen,
      battery,
      os,
      refresh_rate,
      isFlashSale,
      flashSale,
      inStock,
      isAdmin,
      status,
    } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 12));

    const isElevated = Boolean(
      req.user && hasPermission(req.user.role, PERMISSIONS.PRODUCTS_READ)
    );
    const effectiveIsAdmin =
      isElevated && (isAdmin === "true" || isAdmin === "1" || isAdmin === true);

    const filters = {
      brandId,
      categoryId,
      brand,
      category,
      minPrice,
      maxPrice,
      search: search !== undefined && search !== "" ? search : q,
      sort,
      ram,
      rom,
      screen,
      battery,
      os,
      refresh_rate,
      isFlashSale: isFlashSale !== undefined ? isFlashSale : flashSale,
      inStock,
      isAdmin: effectiveIsAdmin,
      status,
      page: Number(page),
      limit: Number(limit),
    };

    const result = await ProductService.filterProducts(filters);
    return handleResponse(res, result);
  } catch (error) {
    return handleError(res, error, "handleFilterProducts");
  }
};

const handleRecommendProducts = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit, 10) || 6;
    const page = parseInt(req.query.page, 10) || 1;
    const result = await ProductService.recommendProducts(id, page, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleRecommendProducts");
  }
};

const handleRecommendFortuneProducts = async (req, res) => {
  try {
    const {
      birthYear,
      gender = "male",
      brandId,
      minPrice,
      maxPrice,
      categoryId,
      sortBy,
    } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 6;

    const result = await ProductService.recommendFortuneProducts({
      birthYear,
      gender,
      brandId,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      categoryId,
      sortBy,
      page,
      limit,
    });
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleRecommendFortuneProducts");
  }
};

const handleGetSmartRecommendations = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 6;
    const result = await ProductService.getSmartRecommendations(req.params.id, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetSmartRecommendations");
  }
};

const handleGetProductBySlug = async (req, res) => {
  try {
    const result = await ProductService.getProductBySlug(req.params.slug);
    if (result.errCode !== 0 && !result.statusCode) {
      result.statusCode = 404;
    }
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetProductBySlug");
  }
};

const handleSemanticSearch = async (req, res) => {
  try {
    const { q, limit } = req.query;
    const result = await ProductService.searchSemanticProducts(q, parseInt(limit, 10) || 5);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleSemanticSearch");
  }
};

const handleGetPersonalizedRecommendations = async (req, res) => {
  try {
    const userId = req.user?.id;
    const limit = parseInt(req.query.limit, 10) || 6;
    const result = await ProductService.getPersonalizedRecommendations(userId, limit);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetPersonalizedRecommendations");
  }
};

const handleGetHomePageData = async (req, res) => {
  try {
    const result = await ProductService.getHomePageData();
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleGetHomePageData");
  }
};

const handleCompareProducts = async (req, res) => {
  try {
    const result = await CompareService.compareProducts(req.query.ids);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleCompareProducts");
  }
};

const handleCompareAiVerdict = async (req, res) => {
  try {
    const { productIds, useCase } = req.body;
    const result = await CompareService.getCompareAiVerdict(productIds, useCase);
    return handleResponse(res, result);
  } catch (e) {
    return handleError(res, e, "handleCompareAiVerdict");
  }
};

module.exports = {
  handleCreateProduct,
  handleGetAllProducts,
  handleGetProductById,
  handleGetProductBySlug,
  handleUpdateProduct,
  handleDeleteProduct,
  handleSearchProducts,
  handleSearchSuggestions,
  handleGetDiscountedProducts,
  handleGetFlashSaleProducts,
  handleFilterProducts,
  handleRecommendProducts,
  handleRecommendFortuneProducts,
  handleGetSmartRecommendations,
  handleSemanticSearch,
  handleGetPersonalizedRecommendations,
  handleGetHomePageData,
  handleCompareProducts,
  handleCompareAiVerdict,
};
