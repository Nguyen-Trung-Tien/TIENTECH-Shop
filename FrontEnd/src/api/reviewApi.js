import axiosClient from "../utils/axiosClient";

export const getReviewsByProductApi = async (
  productId,
  page = 1,
  limit = 5,
  rating = "",
  hasImage = false,
) => {
  try {
    const params = { page, limit };
    if (rating) params.rating = rating;
    if (hasImage) params.hasImage = true;
    const res = await axiosClient.get(`/review/product/${productId}`, {
      params,
    });
    return res;
  } catch (err) {
    console.error("Lỗi khi lấy đánh giá:", err);
    return { errCode: 1, errMessage: "Không thể tải đánh giá" };
  }
};

export const createReviewApi = async (payload) => {
  try {
    const res = await axiosClient.post(`/review/create`, payload);
    return res;
  } catch (err) {
    console.error("Lỗi khi tạo đánh giá:", err);
    // Return error response from server if available
    if (err.response?.data?.errMessage) {
      return { errCode: -1, errMessage: err.response.data.errMessage };
    }
    throw err;
  }
};

export const updateReviewApi = async (reviewId, payload) => {
  try {
    const res = await axiosClient.put(`review/update/${reviewId}`, payload);
    return res;
  } catch (err) {
    console.error("Lỗi cập nhật đánh giá:", err);
    return { errCode: 1, errMessage: "Cập nhật đánh giá thất bại" };
  }
};

export const deleteReviewApi = async (reviewId) => {
  try {
    const res = await axiosClient.delete(`review/delete/${reviewId}`);
    return res;
  } catch (err) {
    console.error("Lỗi xóa đánh giá:", err);
    return { errCode: 1, errMessage: "Xóa đánh giá thất bại" };
  }
};

export const getAllReviewsApi = async (
  page = 1,
  limit = 10,
  rating = "",
  status = "",
) => {
  try {
    const res = await axiosClient.get(`/review/get-all`, {
      params: { page, limit, rating, status },
    });
    return res;
  } catch (err) {
    console.error("Lỗi khi lấy tất cả đánh giá:", err);
    return { errCode: 1, errMessage: "Không thể tải đánh giá" };
  }
};

export const getPendingReviewsApi = async () => {
  try {
    const res = await axiosClient.get(`/review/pending`);
    return res;
  } catch (err) {
    console.error("Lỗi khi lấy ds chờ đánh giá:", err);
    return { errCode: 1, errMessage: "Thao tác thất bại" };
  }
};

export const checkReviewEligibilityApi = async (productId) => {
  try {
    const res = await axiosClient.get(`/review/eligibility/${productId}`);
    return res;
  } catch (err) {
    console.error("Lỗi kiểm tra điều kiện đánh giá:", err);
    return { errCode: 1, data: { eligible: false, reasonCode: 1 } };
  }
};

export const toggleLikeReviewApi = async (reviewId) => {
  try {
    const res = await axiosClient.post(`/review/like/${reviewId}`);
    return res;
  } catch (err) {
    if (err.response?.data) {
      return err.response.data;
    }
    console.error("Lỗi khi like đánh giá:", err);
    return { errCode: 1, errMessage: "Thao tác thất bại" };
  }
};

export const getMyReviewsApi = async () => {
  const res = await axiosClient.get("/review/user");
  return res;
};
