import axiosClient from "../../utils/axiosClient";

export const listPublicArticlesApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/articles", { params });

export const getArticleBySlugApi = (slug: string) =>
  axiosClient.get(`/articles/${encodeURIComponent(slug)}`);

export const listAdminArticlesApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/articles/admin/all", { params });

export const getAdminArticleOverviewApi = () =>
  axiosClient.get("/articles/admin/overview");

export const uploadArticleImageApi = (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  return axiosClient.post("/articles/admin/upload-image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const aiAssistArticleApi = (payload: {
  mode: "outline" | "seo";
  title: string;
  category?: string;
  content?: string;
}) => axiosClient.post("/articles/admin/ai-assist", payload);

export const createArticleApi = (payload: Record<string, unknown>) =>
  axiosClient.post("/articles", payload);

export const updateArticleApi = (id: number, payload: Record<string, unknown>) =>
  axiosClient.put(`/articles/${id}`, payload);

export const deleteArticleApi = (id: number) =>
  axiosClient.delete(`/articles/${id}`);
