const logger = require("../../utils/logger");
const db = require("../../models");
const { AppError, HTTP_STATUS } = require("../../utils/controllerHelper");
const {
  isFlashSaleActive,
  calculateFinalPrice,
} = require("../../utils/priceHelper");

const getAllCartItems = async (userId, { limit, offset }) => {
  try {
    const total = await db.CartItem.count({
      include: [{ model: db.Cart, as: "cart", where: { userId } }],
    });

    const items = await db.CartItem.findAll({
      include: [
        {
          model: db.Cart,
          as: "cart",
          where: { userId },
          attributes: ["id"],
        },
        {
          model: db.Product,
          as: "product",
          attributes: [
            "id",
            "name",
            "basePrice",
            "discount",
            "isFlashSale",
            "flashSalePrice",
            "flashSaleStart",
            "flashSaleEnd",
            "totalStock",
            "isActive",
          ],
          include: [
            {
              model: db.ProductImage,
              as: "images",
              attributes: ["imageUrl", "isPrimary"],
            },
          ],
        },
        {
          model: db.ProductVariant,
          as: "variant",
          attributes: [
            "id",
            "sku",
            "price",
            "stock",
            "attributeValues",
            "discount",
            "salePrice",
            "isActive",
          ],
          include: [
            {
              model: db.ProductImage,
              as: "images",
              attributes: ["imageUrl", "isPrimary"],
            },
          ],
        },
      ],
      limit,
      offset,
      order: [["id", "DESC"]], // Show newest first
    });

    // Map to maintain compatibility with frontend expectations
    const mappedItems = items.map((item) => {
      const plainItem = item.get({ plain: true });

      if (plainItem.product) {
        // Find primary image or first image
        const primaryImage =
          plainItem.product.images?.find((img) => img.isPrimary) ||
          plainItem.product.images?.[0];
        plainItem.product.image = primaryImage ? primaryImage.imageUrl : null;
        plainItem.product.price = plainItem.product.basePrice;
      }

      if (plainItem.variant) {
        // Find variant image or product primary image
        const variantImage =
          plainItem.variant.images?.[0] ||
          plainItem.product?.images?.find((img) => img.isPrimary) ||
          plainItem.product?.images?.[0];
        plainItem.variant.imageUrl = variantImage
          ? variantImage.imageUrl
          : null;
        plainItem.variant.attributes = plainItem.variant.attributeValues;
      }

      // Add real-time price info
      const isFS = isFlashSaleActive(plainItem.product);
      plainItem.isFlashSaleActive = isFS;
      plainItem.finalPrice = calculateFinalPrice(
        plainItem.product,
        plainItem.variant,
      );
      plainItem.flashSaleEnd = plainItem.product?.flashSaleEnd;
      if (plainItem.variant && isFS) {
        plainItem.variant.flashSalePrice = plainItem.finalPrice;
      }

      if (isFS) {
        const original = Number(plainItem.product.basePrice || 0);
        const sale = Number(plainItem.product.flashSalePrice || 0);
        plainItem.flashSaleDiscount =
          original > 0 ? Math.round(((original - sale) / original) * 100) : 0;
      } else if (plainItem.variant) {
        plainItem.discountPercent = Number(plainItem.variant.discount || 0);
      } else {
        plainItem.discountPercent = Number(plainItem.product?.discount || 0);
      }

      return plainItem;
    });

    return { items: mappedItems, total };
  } catch (error) {
    logger.error("Error fetching cart items:", error);
    throw new Error("Error fetching cart items");
  }
};

const getCartItemById = async (id, userId) => {
  const item = await db.CartItem.findOne({
    where: { id },
    include: [
      {
        model: db.Cart,
        as: "cart",
        where: { userId },
        attributes: ["id"],
      },
      {
        model: db.Product,
        as: "product",
        attributes: [
          "id",
          "name",
          "basePrice",
          "discount",
          "isFlashSale",
          "flashSalePrice",
          "flashSaleStart",
          "flashSaleEnd",
          "totalStock",
          "isActive",
        ],
        include: [
          {
            model: db.ProductImage,
            as: "images",
            attributes: ["imageUrl", "isPrimary"],
          },
        ],
      },
      {
        model: db.ProductVariant,
        as: "variant",
        attributes: [
          "id",
          "sku",
          "price",
          "stock",
          "attributeValues",
          "discount",
          "salePrice",
          "isActive",
        ],
        include: [
          {
            model: db.ProductImage,
            as: "images",
            attributes: ["imageUrl", "isPrimary"],
          },
        ],
      },
    ],
  });

  if (!item) return null;

  const plainItem = item.get({ plain: true });
  if (plainItem.product) {
    const primaryImage =
      plainItem.product.images?.find((img) => img.isPrimary) ||
      plainItem.product.images?.[0];
    plainItem.product.image = primaryImage ? primaryImage.imageUrl : null;
    plainItem.product.price = plainItem.product.basePrice;
  }
  if (plainItem.variant) {
    const variantImage =
      plainItem.variant.images?.[0] ||
      plainItem.product?.images?.find((img) => img.isPrimary) ||
      plainItem.product?.images?.[0];
    plainItem.variant.imageUrl = variantImage ? variantImage.imageUrl : null;
    plainItem.variant.attributes = plainItem.variant.attributeValues;
  }

  const isFS = isFlashSaleActive(plainItem.product);
  plainItem.isFlashSaleActive = isFS;
  plainItem.finalPrice = calculateFinalPrice(
    plainItem.product,
    plainItem.variant,
  );
  plainItem.flashSaleEnd = plainItem.product?.flashSaleEnd;
  if (plainItem.variant && isFS) {
    plainItem.variant.flashSalePrice = plainItem.finalPrice;
  }

  if (isFS) {
    const original = Number(plainItem.product.basePrice || 0);
    const sale = Number(plainItem.product.flashSalePrice || 0);
    plainItem.flashSaleDiscount =
      original > 0 ? Math.round(((original - sale) / original) * 100) : 0;
  } else if (plainItem.variant) {
    plainItem.discountPercent = Number(plainItem.variant.discount || 0);
  } else {
    plainItem.discountPercent = Number(plainItem.product?.discount || 0);
  }

  return plainItem;
};

const createCartItem = async (
  { cartId, productId, variantId, quantity },
  userId,
) => {
  if (!productId) {
    throw new AppError("VALIDATION_ERROR", HTTP_STATUS.BAD_REQUEST, [
      { field: "productId", issue: "REQUIRED" },
    ]);
  }
  if (!quantity || quantity < 1) {
    throw new AppError("INVALID_QUANTITY", HTTP_STATUS.BAD_REQUEST, [
      { field: "quantity", issue: "MIN_1" },
    ]);
  }

  let cart = null;
  if (cartId) {
    cart = await db.Cart.findOne({ where: { id: cartId, userId } });
  }

  if (!cart) {
    [cart] = await db.Cart.findOrCreate({
      where: { userId },
      defaults: { userId },
    });
  }

  const product = await db.Product.findByPk(productId);
  if (!product) {
    throw new AppError("PRODUCT_NOT_FOUND", HTTP_STATUS.NOT_FOUND, [
      { field: "productId", issue: "NOT_FOUND" },
    ]);
  }
  if (!product.isActive) {
    throw new AppError("PRODUCT_INACTIVE", HTTP_STATUS.BAD_REQUEST, [
      { field: "productId", issue: "INACTIVE" },
    ]);
  }

  if (product.hasVariants && !variantId) {
    throw new AppError("VARIANT_REQUIRED", HTTP_STATUS.BAD_REQUEST, [
      { field: "variantId", issue: "REQUIRED" },
    ]);
  }

  let variant = null;
  if (variantId) {
    variant = await db.ProductVariant.findOne({
      where: { id: variantId, productId },
    });
    if (!variant) {
      throw new AppError("VARIANT_NOT_FOUND", HTTP_STATUS.NOT_FOUND, [
        { field: "variantId", issue: "NOT_FOUND" },
      ]);
    }
    if (!variant.isActive) {
      throw new AppError("VARIANT_INACTIVE", HTTP_STATUS.BAD_REQUEST, [
        { field: "variantId", issue: "INACTIVE" },
      ]);
    }
  }

  const availableStock = variant ? variant.stock : product.totalStock;
  if (availableStock <= 0) {
    throw new AppError("INVENTORY_OUT_OF_STOCK", HTTP_STATUS.CONFLICT, [
      { field: "quantity", issue: "OUT_OF_STOCK", available: 0 },
    ]);
  }

  // Check if item with SAME productId and SAME variantId exists
  const where = { cartId: cart.id, productId, variantId: variantId || null };

  let cartItem = await db.CartItem.findOne({ where });

  const totalQuantity = (cartItem ? cartItem.quantity : 0) + quantity;
  if (totalQuantity > availableStock) {
    throw new AppError("INVENTORY_OUT_OF_STOCK", HTTP_STATUS.CONFLICT, [
      {
        field: "quantity",
        issue: "EXCEEDS_AVAILABLE_STOCK",
        requested: totalQuantity,
        available: availableStock,
      },
    ]);
  }

  if (cartItem) {
    cartItem.quantity = totalQuantity;
    await cartItem.save();
  } else {
    cartItem = await db.CartItem.create({
      cartId: cart.id,
      productId,
      variantId,
      quantity,
    });
  }

  return await getCartItemById(cartItem.id, userId);
};

const updateCartItem = async (id, data, userId) => {
  const cartItem = await db.CartItem.findOne({
    where: { id },
    include: [
      { model: db.Cart, as: "cart", where: { userId } },
      { model: db.Product, as: "product" },
      { model: db.ProductVariant, as: "variant" },
    ],
  });
  if (!cartItem) {
    throw new AppError("RESOURCE_NOT_FOUND", HTTP_STATUS.NOT_FOUND, [
      { resource: "CartItem", id },
    ]);
  }

  const updatePayload = {};
  if (data.quantity !== undefined) {
    const qty = Number(data.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      throw new AppError("INVALID_QUANTITY", HTTP_STATUS.BAD_REQUEST, [
        { field: "quantity", issue: "MIN_1" },
      ]);
    }

    const availableStock = cartItem.variant
      ? cartItem.variant.stock
      : cartItem.product?.totalStock;
    if (availableStock !== undefined && qty > availableStock) {
      throw new AppError("INVENTORY_OUT_OF_STOCK", HTTP_STATUS.CONFLICT, [
        {
          field: "quantity",
          issue: "EXCEEDS_AVAILABLE_STOCK",
          requested: qty,
          available: availableStock,
        },
      ]);
    }
    updatePayload.quantity = qty;
  }

  if (Object.keys(updatePayload).length > 0) {
    await cartItem.update(updatePayload);
  }
  return await getCartItemById(id, userId);
};

const deleteCartItem = async (id, userId) => {
  const cartItem = await db.CartItem.findOne({
    where: { id },
    include: [{ model: db.Cart, as: "cart", where: { userId } }],
  });
  if (!cartItem) {
    throw new AppError("RESOURCE_NOT_FOUND", HTTP_STATUS.NOT_FOUND, [
      { resource: "CartItem", id },
    ]);
  }
  await cartItem.destroy();
  return true;
};

module.exports = {
  getAllCartItems,
  getCartItemById,
  createCartItem,
  updateCartItem,
  deleteCartItem,
};
