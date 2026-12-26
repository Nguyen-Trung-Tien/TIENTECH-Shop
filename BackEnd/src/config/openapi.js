/**
 * TIENTECH-Shop OpenAPI 3.1 Specification
 * Served at GET /api/v1/docs/openapi.json in non-production environments (or when ENABLE_API_DOCS=true).
 */

const buildOpenApiSpec = () => ({
  openapi: "3.1.0",
  info: {
    title: "TIENTECH-Shop API",
    version: "1.0.0",
    description:
      "REST API for TIENTECH-Shop Storefront & Admin Console. All responses follow the unified Response Envelope `{ success, data, meta }` / `{ success: false, error: { code, details }, meta }`.",
  },
  servers: [
    { url: "/api/v1", description: "Primary API v1" },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "accessToken",
        description: "HttpOnly JWT cookie paired with X-XSRF-TOKEN double-submit header for mutations.",
      },
      csrfHeader: {
        type: "apiKey",
        in: "header",
        name: "X-XSRF-TOKEN",
      },
      idempotencyKey: {
        type: "apiKey",
        in: "header",
        name: "X-Idempotency-Key",
        description: "UUID v4 required for financial and state-mutating checkout/return endpoints.",
      },
    },
    schemas: {
      SuccessEnvelope: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          data: { type: "object", nullable: true },
          meta: {
            type: "object",
            properties: {
              requestId: { type: "string" },
              page: { type: "integer" },
              limit: { type: "integer" },
              total: { type: "integer" },
              totalPages: { type: "integer" },
            },
          },
        },
      },
      ErrorEnvelope: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "INVENTORY_OUT_OF_STOCK" },
              details: { type: "array", items: { type: "object" } },
            },
          },
          meta: {
            type: "object",
            properties: { requestId: { type: "string" } },
          },
        },
      },
    },
  },
  tags: [
    { name: "Auth & Users", description: "/user, /address, /wishlist, /notifications" },
    { name: "Catalog", description: "/product, /category, /brand, /attribute, /product-variant, /product-image, /review" },
    { name: "Cart & Orders", description: "/cart, /cart-item, /order, /order-item, /shipping, /invoices" },
    { name: "Payments & Marketing", description: "/payment, /vnpay, /paypal, /voucher, /loyalty" },
    { name: "Support & AI Suite", description: "/chat, /live-chat, /contact, /warranty, /trade-in, /alert, /articles" },
    { name: "Admin & Operations", description: "/admin, /audit-log, /inventory, /abandoned-cart, /system, /seo" },
  ],
  paths: {
    "/user/login": { post: { tags: ["Auth & Users"], summary: "Authenticate user & issue HttpOnly cookies" } },
    "/user/refresh-token": { post: { tags: ["Auth & Users"], summary: "Rotate refresh token & issue new access cookie" } },
    "/product/get-all-product": { get: { tags: ["Catalog"], summary: "List products with pagination and filters" } },
    "/product/flash-sale": { get: { tags: ["Catalog"], summary: "List active and upcoming Flash Sale products" } },
    "/product/semantic-search": { get: { tags: ["Catalog"], summary: "Hybrid vector + keyword product search (AI quota guarded)" } },
    "/cart-item": { post: { tags: ["Cart & Orders"], summary: "Add item to cart with stock & variant validation" } },
    "/order/create-new-order": {
      post: {
        tags: ["Cart & Orders"],
        summary: "Create order with LOCK.UPDATE inventory & Flash Sale quota enforcement",
        security: [{ cookieAuth: [], csrfHeader: [], idempotencyKey: [] }],
      },
    },
    "/order/track": { post: { tags: ["Cart & Orders"], summary: "Public guest order tracking by orderCode + contact" } },
    "/order/return-request": {
      post: {
        tags: ["Cart & Orders"],
        summary: "Submit order return request (idempotency guarded)",
        security: [{ cookieAuth: [], csrfHeader: [], idempotencyKey: [] }],
      },
    },
    "/shipping/calculate-fee": { post: { tags: ["Cart & Orders"], summary: "Calculate shipping fee (Single Source of Truth)" } },
    "/live-chat/attachments": { post: { tags: ["Support & AI Suite"], summary: "Upload live-chat image (requires user auth or valid sessionId + guestToken)" } },
    "/trade-in/estimate": { post: { tags: ["Support & AI Suite"], summary: "AI Trade-In valuation (AI quota guarded)" } },
  },
});

module.exports = { buildOpenApiSpec };
