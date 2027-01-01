const logger = require("../../utils/logger");
const db = require("../../models");
const BaseService = require("../BaseService");
const { slugify } = require("../../utils/slugHelper");
const { getCache, setCache, deleteCacheByPattern } = require("../../config/redis");

class CategoryService extends BaseService {
  constructor() {
    super(db.Category, "Category");
  }

  async getAllCategories(page = 1, limit = 10, searchTerm = "") {
    const cacheKey = `categories_page_${page}_limit_${limit}_search_${searchTerm || "all"}`;
    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return cachedData;
    }

    const options = {
      searchFields: ["name"],
      attributes: {
        include: [
          [
            db.sequelize.literal(`(
              SELECT COUNT(*) 
              FROM Products AS p 
              WHERE p.categoryId = Category.id AND p.isActive = true
            )`),
            "productCount",
          ],
        ],
      },
      include: [
        {
          model: db.Category,
          as: "subcategories",
          attributes: ["id", "name", "slug"],
        },
        {
          model: db.Category,
          as: "parent",
          attributes: ["id", "name", "slug"],
        },
      ],
      order: [["id", "ASC"]],
    };

    const result = await this.getAll(page, limit, searchTerm, options);

    if (result.errCode === 0) {
      result.data = result.data.map((cat) => {
        const catJson = cat.toJSON();
        return {
          ...catJson,
          productCount: Number(catJson.productCount || 0),
        };
      });

      // Cache for 1 hour
      await setCache(cacheKey, result, 3600);
    }
    return result;
  }

  async getCategoryBySlug(slug) {
    return await this.getOne(
      { slug },
      {
        include: [
          {
            model: db.Category,
            as: "subcategories",
            attributes: ["id", "name", "slug"],
          },
          {
            model: db.Category,
            as: "parent",
            attributes: ["id", "name", "slug"],
          },
        ],
      },
    );
  }

  async getCategoryById(id) {
    return await this.getById(id, {
      include: [
        {
          model: db.Category,
          as: "subcategories",
          attributes: ["id", "name", "slug"],
        },
        {
          model: db.Category,
          as: "parent",
          attributes: ["id", "name", "slug"],
        },
      ],
    });
  }

  async createCategory(data) {
    if (data.name) {
      const exist = await this.model.findOne({
        where: { name: data.name },
        paranoid: false,
      });
      if (exist) return { errCode: 2, statusCode: 409, code: "CATEGORY_NAME_EXISTS", errMessage: "Tên danh mục đã tồn tại" };
      if (!data.slug) data.slug = slugify(data.name);
    }
    const result = await this.create(data);
    await deleteCacheByPattern("categories_page_*");
    return result;
  }

  async updateCategory(id, data) {
    const numericId = Number(id);
    if (data.parentId !== undefined && data.parentId !== null && data.parentId !== "") {
      const nextParentId = Number(data.parentId);
      if (nextParentId === numericId) {
        return {
          errCode: 400,
          statusCode: 400,
          code: "CATEGORY_CYCLE_DETECTED",
          errMessage: "CATEGORY_CYCLE_DETECTED",
        };
      }
      // Walk up ancestors to prevent parent-child cycles (A -> B -> A)
      const visited = new Set([numericId]);
      let cursor = nextParentId;
      while (cursor) {
        if (visited.has(cursor)) {
          return {
            errCode: 400,
            statusCode: 400,
            code: "CATEGORY_CYCLE_DETECTED",
            errMessage: "CATEGORY_CYCLE_DETECTED",
          };
        }
        visited.add(cursor);
        const parentNode = await this.model.findByPk(cursor, { attributes: ["id", "parentId"] });
        if (!parentNode) {
          return {
            errCode: 404,
            statusCode: 404,
            code: "PARENT_CATEGORY_NOT_FOUND",
            errMessage: "PARENT_CATEGORY_NOT_FOUND",
          };
        }
        cursor = parentNode.parentId ? Number(parentNode.parentId) : null;
      }
    }
    if (data.name && !data.slug) {
      data.slug = slugify(data.name);
    }
    const result = await this.update(id, data);
    await deleteCacheByPattern("categories_page_*");
    return result;
  }

  async deleteCategory(id) {
    try {
      const category = await db.Category.findByPk(id, {
        include: [
          { model: db.Product, as: "products", attributes: ["id"] },
          { model: db.Category, as: "subcategories", attributes: ["id"] },
        ],
      });

      if (!category) {
        return { errCode: 1, errMessage: "Danh mục không tồn tại" };
      }

      if (category.products && category.products.length > 0) {
        return {
          errCode: 2,
          errMessage: "Không thể xóa danh mục đang có sản phẩm. Vui lòng chuyển sản phẩm sang danh mục khác trước.",
        };
      }

      if (category.subcategories && category.subcategories.length > 0) {
        return {
          errCode: 3,
          errMessage: "Không thể xóa danh mục đang có danh mục con.",
        };
      }

      await category.destroy();
      await deleteCacheByPattern("categories_page_*");
      return { errCode: 0, errMessage: "Xóa danh mục thành công" };
    } catch (e) {
      logger.error("Error in CategoryService.deleteCategory:", e);
      return { errCode: -1, errMessage: e.message };
    }
  }
}

module.exports = new CategoryService();
