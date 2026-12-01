const authSchemas = require("../validators/schemas/auth.schema");
const catalogSchemas = require("../validators/schemas/catalog.schema");
const orderSchemas = require("../validators/schemas/order.schema");
const engagementSchemas = require("../validators/schemas/engagement.schema");

const allSchemas = {
  ...authSchemas,
  ...catalogSchemas,
  ...orderSchemas,
  ...engagementSchemas,
};

module.exports = {
  ...allSchemas,
  createOrderSchema: allSchemas.orderSchema,
  updateProductStatusSchema: allSchemas.updateProductSchema,
};
