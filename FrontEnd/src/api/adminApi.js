import axiosClient from "../utils/axiosClient";

export const getDashboard = async (period) => {
  try {
    const res = await axiosClient.get("/admin/dashboard", {
      params: period ? { period } : undefined,
    });
    return res;
  } catch (error) {
    console.error("Error getting dashboard:", error);
    throw error;
  }
};

export const exportRevenue = async () => {
  try {
    const res = await axiosClient.get("/admin/export-revenue", {
      responseType: "blob",
    });
    return res;
  } catch (error) {
    console.error("Error exporting revenue:", error);
    throw error;
  }
};

export const getAIInsights = async () => {
  try {
    const res = await axiosClient.get("/admin/ai-insights");
    return res;
  } catch (error) {
    console.error("Error getting AI insights:", error);
    throw error;
  }
};

export const getRevenueForecastApi = async () => {
  try {
    const res = await axiosClient.get("/admin/revenue-forecast");
    return res;
  } catch (error) {
    console.error("Error getting revenue forecast:", error);
    throw error;
  }
};

export const globalSearchApi = async (query) => {
  try {
    const res = await axiosClient.get(`/admin/global-search?q=${encodeURIComponent(query)}`);
    return res;
  } catch (error) {
    console.error("Error in global search API:", error);
    throw error;
  }
};

export const getAdminCounters = async () => {
  try {
    const res = await axiosClient.get("/admin/counters");
    return res;
  } catch (error) {
    console.error("Error getting admin counters:", error);
    throw error;
  }
};

export const syncEmbeddings = async (mode = "missing") => {
  try {
    const res = await axiosClient.post("/admin/sync-embeddings", { mode });
    return res;
  } catch (error) {
    console.error("Error syncing embeddings:", error);
    throw error;
  }
};

export const getVectorStatusApi = async () => {
  try {
    return await axiosClient.get("/admin/vector-status");
  } catch (error) {
    console.error("Error getting vector status:", error);
    throw error;
  }
};

export const reloadVectorIndexApi = async () => {
  try {
    return await axiosClient.post("/admin/vector-reload", {});
  } catch (error) {
    console.error("Error reloading vector index:", error);
    throw error;
  }
};

export const getRevenueStats = async (period) => {
  try {
    const res = await axiosClient.get(`/admin/dashboard?period=${period}`);
    return res;
  } catch (error) {
    console.error("Error getting revenue stats:", error);
    throw error;
  }
};

export const generateProductDescriptionApi = async (name, keywords) => {
  try {
    const res = await axiosClient.post("/admin/generate-description", { name, keywords });
    return res;
  } catch (error) {
    console.error("Error generating AI description:", error);
    throw error;
  }
};
