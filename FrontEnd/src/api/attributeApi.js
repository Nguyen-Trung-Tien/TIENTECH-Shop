import axiosClient from "../utils/axiosClient";

/**
 * Lấy tất cả thuộc tính và giá trị (RAM, ROM, OS...)
 */
export const getAllAttributesApi = async () => {
  const res = await axiosClient.get("/attribute/get-all");
  return res;
};

export const createAttributeApi = (payload) =>
  axiosClient.post("/attribute/create", payload);

export const updateAttributeApi = (id, payload) =>
  axiosClient.put(`/attribute/update/${id}`, payload);

export const deleteAttributeApi = (id) =>
  axiosClient.delete(`/attribute/delete/${id}`);

export const addAttributeValueApi = (id, value) =>
  axiosClient.post(`/attribute/${id}/values`, { value });

export const deleteAttributeValueApi = (valueId) =>
  axiosClient.delete(`/attribute/values/${valueId}`);
