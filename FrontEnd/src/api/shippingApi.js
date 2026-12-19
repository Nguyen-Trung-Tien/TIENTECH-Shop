import axiosClient from "../utils/axiosClient";

export const calculateShippingFeeApi = (payload) =>
  axiosClient.post("/shipping/calculate-fee", payload);

export const createShipmentApi = (orderId, payload = { provider: "ghn" }) =>
  axiosClient.post(`/shipping/admin/create-shipment/${orderId}`, payload);
