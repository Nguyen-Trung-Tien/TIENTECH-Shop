import axiosClient from "../utils/axiosClient";

export const requestInvoiceApi = (payload) =>
  axiosClient.post("/invoices/request", payload);

export const getInvoiceByOrderApi = (orderId) =>
  axiosClient.get(`/invoices/order/${orderId}`);

export const listMyInvoicesApi = (params = {}) =>
  axiosClient.get("/invoices/my", { params });

export const listAdminInvoicesApi = (params = {}) =>
  axiosClient.get("/invoices/admin/all", { params });

export const issueInvoiceApi = (id, payload) =>
  axiosClient.put(`/invoices/admin/${id}/issue`, payload);

export const deleteAdminInvoiceApi = (id) =>
  axiosClient.delete(`/invoices/admin/${id}`);
