import axiosClient from "../../utils/axiosClient";

export const listPublicArticlesApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/articles", { params });

export const getArticleBySlugApi = (slug: string) =>
  axiosClient.get(`/articles/${encodeURIComponent(slug)}`);

export const listAdminArticlesApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/articles/admin/all", { params });

export const createArticleApi = (payload: Record<string, unknown>) =>
  axiosClient.post("/articles", payload);

export const updateArticleApi = (id: number, payload: Record<string, unknown>) =>
  axiosClient.put(`/articles/${id}`, payload);

export const deleteArticleApi = (id: number) =>
  axiosClient.delete(`/articles/${id}`);
