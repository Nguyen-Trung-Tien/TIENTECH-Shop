const logger = require("../../utils/logger");
const db = require("../../models");
const { Op } = require("sequelize");
const { getPagination, getPagingData } = require("../../utils/paginationHelper");
const { getCache, setCache } = require("../../config/redis");
const {
  applyFlashSaleToProduct,
  clearProductCache,
} = require("./productHelper");

const getFlashSaleProducts = async (page = 1, limit = 10) => {
  const cacheKey = `flash_sale_products_${page}_${limit}`;
  try {
    const cachedData = await getCache(cacheKey);
    if (cachedData) return cachedData;

    const now = new Date();
    const { offset, limit: l } = getPagination(page, limit);
    
    const activeData = await db.Product.findAndCountAll({
      where: {
        isActive: true,
        isFlashSale: true,
        [Op.and]: [
          { [Op.or]: [{ flashSaleStart: null }, { flashSaleStart: { [Op.lte]: now } }] },
          { [Op.or]: [{ flashSaleEnd: null }, { flashSaleEnd: { [Op.gte]: now } }] },
        ],
      },
      attributes: { exclude: ["embedding"] },
      include: [
        { model: db.Category, as: "category" },
        { model: db.Brand, as: "brand" },
        {
          model: db.ProductImage,
          as: "images",
          attributes: ["imageUrl", "isPrimary"],
        },
        {
          model: db.Review,
          as: "reviews",
          attributes: ["id", "rating"],
          required: false,
        },
        {
          model: db.ProductVariant,
          as: "variants",
          include: [
            {
              model: db.AttributeValue,
              as: "attributes",
              include: [{ model: db.Attribute, as: "attribute", attributes: ["id", "name", "code"] }],
            },
            { model: db.ProductImage, as: "images" },
          ],
        },
      ],
      limit: l,
      offset,
      order: [["flashSaleStart", "ASC"]],
      distinct: true,
    });

    const upcomingData = await db.Product.findAll({
      where: {
        isActive: true,
        isFlashSale: true,
        flashSaleStart: { 
          [Op.gt]: now,
          [Op.lte]: new Date(now.getTime() + 24 * 60 * 60 * 1000) 
        },
      },
      attributes: { exclude: ["embedding"] },
      include: [
        {
          model: db.ProductImage,
          as: "images",
          attributes: ["imageUrl", "isPrimary"],
        },
        {
          model: db.Review,
          as: "reviews",
          attributes: ["id", "rating"],
          required: false,
        },
        {
          model: db.ProductVariant,
          as: "variants",
          include: [
            {
              model: db.AttributeValue,
              as: "attributes",
              include: [{ model: db.Attribute, as: "attribute", attributes: ["id", "name", "code"] }],
            },
            { model: db.ProductImage, as: "images" },
          ],
        },
      ],
      limit: 6,
      order: [["flashSaleStart", "ASC"]],
    });

    const pagingData = getPagingData(activeData, page, l);

    const nextFlashSale = await db.Product.findOne({
      where: {
        isActive: true,
        isFlashSale: true,
        flashSaleStart: { [Op.gt]: now },
      },
      order: [["flashSaleStart", "ASC"]],
      attributes: ["flashSaleStart"],
    });

    const products = pagingData.items.map((p) => {
      const pJSON = p.toJSON();
      const primary = pJSON.images?.find((i) => i.isPrimary) || pJSON.images?.[0];
      return applyFlashSaleToProduct({
        ...pJSON,
        image: primary?.imageUrl || null,
        variants: pJSON.variants?.map((v) => ({
          ...v,
          imageUrl: v.images?.[0]?.imageUrl || null,
        })) || [],
      });
    });

    const upcomingProducts = upcomingData.map((p) => {
      const pJSON = p.toJSON();
      const primary = pJSON.images?.find((i) => i.isPrimary) || pJSON.images?.[0];
      return {
        ...pJSON,
        image: primary?.imageUrl || null,
        variants: pJSON.variants?.map((v) => ({
          ...v,
          imageUrl: v.images?.[0]?.imageUrl || null,
        })) || [],
      };
    });

    const result = {
      errCode: 0,
      products,
      upcomingProducts,
      nextFlashSaleStart: nextFlashSale ? nextFlashSale.flashSaleStart : null,
      pagination: {
        totalItems: pagingData.totalItems,
        totalPages: pagingData.totalPages,
        currentPage: pagingData.currentPage,
      },
      currentPage: pagingData.currentPage,
      totalPages: pagingData.totalPages
    };

    // Cache for short duration since flash sales are time-sensitive
    await setCache(cacheKey, result, 60);

    return result;
  } catch (error) {
    logger.error("Error in getFlashSaleProducts:", error);
    return { errCode: 1, errMessage: error.message };
  }
};

const getDiscountedProducts = async (page = 1, limit = 10) => {
  const cacheKey = `discounted_products_${page}_${limit}`;
  try {
    const cachedData = await getCache(cacheKey);
    if (cachedData) return cachedData;

    const { offset, limit: l } = getPagination(page, limit);
    const now = new Date();
    const data = await db.Product.findAndCountAll({
      where: {
        isActive: true,
        [Op.or]: [
          { discount: { [Op.gt]: 0 } },
          {
            isFlashSale: true,
            flashSaleStart: { [Op.lte]: now },
            flashSaleEnd: { [Op.gte]: now },
          },
        ],
      },
      attributes: { exclude: ["embedding"] },
      include: [
        { model: db.Category, as: "category" },
        { model: db.Brand, as: "brand" },
        {
          model: db.ProductImage,
          as: "images",
          attributes: ["imageUrl", "isPrimary"],
        },
        {
          model: db.Review,
          as: "reviews",
          attributes: ["id", "rating"],
          required: false,
        },
      ],
      limit: l,
      offset,
      order: [["createdAt", "DESC"]],
      distinct: true,
    });

    const pagingData = getPagingData(data, page, l);
    const { items, ...paginationMetadata } = pagingData;

    const result = {
      errCode: 0,
      products: items.map((p) => {
        const pJSON = p.toJSON();
        const primary =
          pJSON.images?.find((i) => i.isPrimary) || pJSON.images?.[0];
        return applyFlashSaleToProduct({
          ...pJSON,
          image: primary?.imageUrl || null,
        });
      }),
      pagination: paginationMetadata,
    };

    await setCache(cacheKey, result, 300);

    return result;
  } catch (error) {
    logger.error("Error in getDiscountedProducts:", error);
    return { errCode: 1, errMessage: error.message };
  }
};

const disableExpiredFlashSales = async () => {
  try {
    const now = new Date();
    const [updated] = await db.Product.update(
      { isFlashSale: false, flashSaleSold: 0 },
      {
        where: {
          isFlashSale: true,
          flashSaleEnd: { [Op.lte]: now },
        },
      },
    );

    if (updated > 0) {
      clearProductCache();
    }

    return { errCode: 0, updated };
  } catch (error) {
    logger.error("Error disabling expired flash sales:", error);
    return { errCode: 1, errMessage: error.message };
  }
};

module.exports = {
  getFlashSaleProducts,
  getDiscountedProducts,
  disableExpiredFlashSales,
};
