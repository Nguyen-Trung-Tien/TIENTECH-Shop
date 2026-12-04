"use strict";

const {
  tableExists,
  addColumnIfNotExists,
  removeColumnIfExists,
  addIndexIfNotExists,
  removeIndexIfExists,
} = require("../utils/migrationHelper");

const constraintExists = async (queryInterface, tableName, constraintName) => {
  const [rows] = await queryInterface.sequelize.query(
    `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = DATABASE()
       AND LOWER(TABLE_NAME) = LOWER(:tableName)
       AND LOWER(CONSTRAINT_NAME) = LOWER(:constraintName)
     LIMIT 1`,
    {
      replacements: { tableName, constraintName },
    },
  );
  return rows.length > 0;
};

const addCheckIfNotExists = async (queryInterface, tableName, constraintName, expression) => {
  if (!(await tableExists(queryInterface, tableName))) return false;
  if (await constraintExists(queryInterface, tableName, constraintName)) return false;
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${tableName}\` ADD CONSTRAINT \`${constraintName}\` CHECK (${expression})`,
  );
  return true;
};

const dropCheckIfExists = async (queryInterface, tableName, constraintName) => {
  if (!(await tableExists(queryInterface, tableName))) return false;
  if (!(await constraintExists(queryInterface, tableName, constraintName))) return false;
  await queryInterface.sequelize.query(
    `ALTER TABLE \`${tableName}\` DROP CHECK \`${constraintName}\``,
  );
  return true;
};

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Orders.idempotencyKey + UNIQUE index
    await addColumnIfNotExists(queryInterface, "Orders", "idempotencyKey", {
      type: Sequelize.STRING(128),
      allowNull: true,
    });
    await addIndexIfNotExists(queryInterface, "Orders", ["idempotencyKey"], {
      name: "uq_orders_idempotency_key",
      unique: true,
    });

    // 2. Missing FK Indexes & Composite Indexes
    await addIndexIfNotExists(queryInterface, "UserAddresses", ["userId"], {
      name: "idx_user_addresses_user_id",
    });
    await addIndexIfNotExists(queryInterface, "Wishlists", ["userId", "productId"], {
      name: "idx_wishlists_user_product",
    });
    await addIndexIfNotExists(queryInterface, "Reviews", ["productId", "userId"], {
      name: "idx_reviews_product_user",
    });
    await addIndexIfNotExists(queryInterface, "ReviewLikes", ["reviewId", "userId"], {
      name: "idx_review_likes_review_user",
    });
    await addIndexIfNotExists(queryInterface, "WarrantyRecords", ["userId", "serialNumber"], {
      name: "idx_warranty_records_user_serial",
    });
    await addIndexIfNotExists(queryInterface, "TradeInRequests", ["userId"], {
      name: "idx_trade_in_requests_user_id",
    });
    await addIndexIfNotExists(queryInterface, "Products", ["categoryId", "isActive"], {
      name: "idx_products_category_active",
    });
    await addIndexIfNotExists(
      queryInterface,
      "Products",
      ["categoryId", "brandId", "isActive", "basePrice"],
      {
        name: "idx_products_catalog_filter",
      },
    );

    // 3. CHECK Constraints for stock, quantity, and monetary fields
    await addCheckIfNotExists(
      queryInterface,
      "ProductVariants",
      "chk_product_variants_stock_nonneg",
      "stock >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "ProductVariants",
      "chk_product_variants_price_nonneg",
      "price >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "Products",
      "chk_products_base_price_nonneg",
      "basePrice >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "Products",
      "chk_products_total_stock_nonneg",
      "totalStock >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "OrderItems",
      "chk_order_items_quantity_pos",
      "quantity > 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "OrderItems",
      "chk_order_items_price_nonneg",
      "price >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "CartItems",
      "chk_cart_items_quantity_pos",
      "quantity > 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "Orders",
      "chk_orders_total_price_nonneg",
      "totalPrice >= 0",
    );
    await addCheckIfNotExists(
      queryInterface,
      "Orders",
      "chk_orders_discount_nonneg",
      "discountAmount >= 0",
    );
  },

  async down(queryInterface) {
    await dropCheckIfExists(queryInterface, "Orders", "chk_orders_discount_nonneg");
    await dropCheckIfExists(queryInterface, "Orders", "chk_orders_total_price_nonneg");
    await dropCheckIfExists(queryInterface, "CartItems", "chk_cart_items_quantity_pos");
    await dropCheckIfExists(queryInterface, "OrderItems", "chk_order_items_price_nonneg");
    await dropCheckIfExists(queryInterface, "OrderItems", "chk_order_items_quantity_pos");
    await dropCheckIfExists(queryInterface, "Products", "chk_products_total_stock_nonneg");
    await dropCheckIfExists(queryInterface, "Products", "chk_products_base_price_nonneg");
    await dropCheckIfExists(queryInterface, "ProductVariants", "chk_product_variants_price_nonneg");
    await dropCheckIfExists(queryInterface, "ProductVariants", "chk_product_variants_stock_nonneg");

    await removeIndexIfExists(queryInterface, "Products", "idx_products_catalog_filter");
    await removeIndexIfExists(queryInterface, "Products", "idx_products_category_active");
    await removeIndexIfExists(queryInterface, "TradeInRequests", "idx_trade_in_requests_user_id");
    await removeIndexIfExists(queryInterface, "WarrantyRecords", "idx_warranty_records_user_serial");
    await removeIndexIfExists(queryInterface, "ReviewLikes", "idx_review_likes_review_user");
    await removeIndexIfExists(queryInterface, "Reviews", "idx_reviews_product_user");
    await removeIndexIfExists(queryInterface, "Wishlists", "idx_wishlists_user_product");
    await removeIndexIfExists(queryInterface, "UserAddresses", "idx_user_addresses_user_id");

    await removeIndexIfExists(queryInterface, "Orders", "uq_orders_idempotency_key");
    await removeColumnIfExists(queryInterface, "Orders", "idempotencyKey");
  },
};
