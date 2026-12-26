import axiosClient from "../utils/axiosClient";

export const getAllOrders = async (
  page = 1,
  limit = 10,
  searchTerm = "",
  status = "",
  isReturn = false,
  isCancelRequested = false,
  startDate = "",
  endDate = "",
) => {
  try {
    const params = { page, limit, searchTerm, status, isReturn, isCancelRequested };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const res = await axiosClient.get("/order/get-all-orders", { params });
    return res;
  } catch (error) {
    console.error("Error getting all orders:", error);
    throw error;
  }
};

export const getOrderById = async (orderId) => {
  try {
    const res = await axiosClient.get(`/order/get-order/${orderId}`);
    return res;
  } catch (error) {
    console.error("Error getting order by id:", error);
    throw error;
  }
};

export const createOrder = async (data, config = {}) => {
  try {
    const res = await axiosClient.post("/order/create-new-order", data, config);
    return res;
  } catch (error) {
    console.error("Error creating order:", error?.response?.data || error);
    throw error;
  }
};

export const updateOrderStatus = async (orderId, status, reason = "") => {
  try {
    const res = await axiosClient.put(
      `/order/update-status-order/${orderId}/status`,
      { status, reason },
    );
    return res;
  } catch (error) {
    console.error("Error updating order status:", error);
    throw error;
  }
};

export const bulkUpdateOrderStatus = async (
  orderIds,
  status,
  reason = "",
  idempotencyKey = "",
) => {
  try {
    const headers = {};
    if (idempotencyKey) {
      headers["X-Idempotency-Key"] = idempotencyKey;
    }
    const res = await axiosClient.put(
      "/order/bulk-update-status",
      {
        orderIds,
        status,
        reason,
      },
      { headers },
    );
    return res;
  } catch (error) {
    console.error("Error bulk updating order status:", error);
    throw error;
  }
};

export const deleteOrder = async (orderId) => {
  try {
    const res = await axiosClient.delete(`/order/delete-order/${orderId}`);
    return res;
  } catch (error) {
    console.error("Error deleting order:", error);
    throw error;
  }
};

export const getOrdersByUserId = async (
  userId,
  page = 1,
  limit = 10,
  status = "",
) => {
  try {
    const res = await axiosClient.get(`/order/user/${userId}`, {
      params: { page, limit, status },
    });
    return res;
  } catch (err) {
    console.error("Error fetching user orders:", err);
    throw err;
  }
};

export const changePaymentMethod = async (orderId, paymentMethod) => {
  try {
    const res = await axiosClient.put(
      `/order/change-payment-method/${orderId}`,
      {
        paymentMethod,
      },
    );
    return res;
  } catch (error) {
    console.error("Error changing payment method:", error);
    throw error;
  }
};

export const trackOrderPublic = async ({ orderCode, contact }) => {
  try {
    const res = await axiosClient.post("/order/track", { orderCode, contact });
    return res;
  } catch (error) {
    console.error("Error tracking order:", error);
    throw error;
  }
};

export const getActiveOrdersByUserApi = async (userId) => {
  const res = await axiosClient.get(`/order/active/${userId}`);
  return res;
};
