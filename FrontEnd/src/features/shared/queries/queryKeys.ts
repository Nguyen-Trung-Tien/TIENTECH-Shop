/**
 * Centralized TanStack Query v5 Key Factory (Single Source of Truth).
 * All domain query modules and components should reference `queryKeys`
 * to ensure consistent cache invalidation and zero key collisions.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => ["auth", "me"] as const,
  },
  cart: {
    all: ["cart"] as const,
    items: (page = 1, limit = 100) => ["cart", "items", page, limit] as const,
  },
  admin: {
    all: ["admin"] as const,
    dashboard: (period = "7d") => ["admin", "dashboard", period] as const,
    revenue: (range: string) => ["admin", "revenue", range] as const,
    aiInsights: () => ["admin", "ai-insights"] as const,
    revenueForecast: () => ["admin", "revenue-forecast"] as const,
    search: (q: string) => ["admin", "search", q] as const,
    userMetrics: () => ["admin", "users", "metrics"] as const,
    userAuditLogs: (targetUserId: string | number | undefined, page = 1, limit = 6) =>
      ["admin", "users", "audit-logs", targetUserId ?? "all", page, limit] as const,
  },
  catalog: {
    all: ["catalog"] as const,
    home: ["catalog", "home"] as const,
    personalizedRecs: (limit: number) =>
      ["catalog", "personalized-recs", limit] as const,
    brands: (limit?: number) => ["catalog", "brands", limit ?? "all"] as const,
    categories: (limit?: number) =>
      ["catalog", "categories", limit ?? "all"] as const,
    attributes: ["catalog", "attributes"] as const,
    compare: (ids: number[]) =>
      ["compare", "products", [...ids].sort((a, b) => a - b).join(",")] as const,
  },
  product: {
    all: ["product"] as const,
    detail: (idOrSlug: string | number) =>
      ["product", "detail", String(idOrSlug)] as const,
    filter: (params: Record<string, unknown>) =>
      ["product", "filter", params] as const,
    flashSale: (page = 1, limit = 12) =>
      ["product", "flash-sale", page, limit] as const,
    smartRecs: (id: string | number, limit = 6) =>
      ["product", "smart-recs", String(id), limit] as const,
  },
  orders: {
    all: ["orders"] as const,
    userOrders: (userId: string | number, page = 1, limit = 10, status = "") =>
      ["orders", "user", String(userId), page, limit, status] as const,
    detail: (orderId: string | number) =>
      ["orders", "detail", String(orderId)] as const,
    adminList: (params: Record<string, unknown>) =>
      ["orders", "admin", params] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: (params: Record<string, unknown>) =>
      ["payments", "list", params] as const,
    summary: (startDate: string, endDate: string) =>
      ["payments", "summary", startDate, endDate] as const,
  },
  contactTickets: {
    all: ["contact-tickets"] as const,
    adminList: (params: Record<string, unknown>) =>
      ["contact-tickets", "admin", params] as const,
    myList: (params: Record<string, unknown>) =>
      ["contact-tickets", "my", params] as const,
  },
  liveChat: {
    all: ["live-chat"] as const,
    sessions: (statusFilter: string, page: number) =>
      ["live-chat", "sessions", statusFilter, page] as const,
    messages: (sessionId: string) =>
      ["live-chat", "messages", sessionId] as const,
  },
  ai: {
    all: ["ai"] as const,
    pricePredict: (productId: string | number) =>
      ["ai", "price-predict", String(productId)] as const,
    fengShuiDetail: (birthYear: number, gender: string) =>
      ["ai", "fengshui-detail", birthYear, gender] as const,
    fortuneProducts: (params: Record<string, unknown>) =>
      ["ai", "fortune-products", params] as const,
  },
};
