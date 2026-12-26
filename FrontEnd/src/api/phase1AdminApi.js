import axiosClient from "../utils/axiosClient";

// Trade-In Admin
export const getAdminTradeInRequestsApi = (params = {}) =>
  axiosClient.get("/trade-in/admin/all", { params });

export const updateAdminTradeInQuoteApi = (id, payload) =>
  axiosClient.put(`/trade-in/admin/${id}`, payload);

export const deleteAdminTradeInApi = (id) =>
  axiosClient.delete(`/trade-in/admin/${id}`);

// Warranty Admin
export const getAdminWarrantiesApi = (params = {}) =>
  axiosClient.get("/warranty/admin/all", { params });

export const registerAdminWarrantyApi = (payload) =>
  axiosClient.post("/warranty/register", payload);

export const updateAdminWarrantyClaimApi = (id, payload) =>
  axiosClient.put(`/warranty/${id}/claim`, payload);

export const deleteAdminWarrantyApi = (id) =>
  axiosClient.delete(`/warranty/admin/${id}`);

// Inventory Logs Admin
export const getAdminInventoryLogsApi = (params = {}) =>
  axiosClient.get("/admin/inventory-logs", { params });

export const getAdminInventoryOverviewApi = () =>
  axiosClient.get("/admin/inventory-logs/overview");

export const getAdminInventoryStockApi = (params = {}) =>
  axiosClient.get("/admin/inventory-logs/stock", { params });

export const adjustAdminInventoryStockApi = (payload) =>
  axiosClient.post("/admin/inventory-logs/adjust", payload);

export const batchAdjustAdminInventoryStockApi = (payload) =>
  axiosClient.post("/admin/inventory-logs/batch-adjust", payload);

// Audit Logs Admin
export const getAdminAuditLogsApi = (params = {}) =>
  axiosClient.get("/admin/audit-logs", { params });

// Abandoned Carts Admin
export const getAdminLiveAbandonedCartsApi = (params = {}) =>
  axiosClient.get("/admin/abandoned-carts/live", { params });

export const getAdminAbandonedCartsApi = (params = {}) =>
  axiosClient.get("/admin/abandoned-carts", { params });

export const runAdminAbandonedCartRemindersApi = () =>
  axiosClient.post("/admin/abandoned-carts/send-reminders");

export const sendAdminCartReminderApi = (cartId, payload = {}) =>
  axiosClient.post(`/admin/abandoned-carts/${cartId}/remind`, payload);

export const deleteAdminAbandonedCartLogApi = (id) =>
  axiosClient.delete(`/admin/abandoned-carts/${id}`);
