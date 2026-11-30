import axiosClient from "../../utils/axiosClient";

export type AlertType = "price_drop" | "back_in_stock";

export interface ProductAlertItem {
  id: number;
  productId: number;
  variantId?: number | null;
  alertType: AlertType;
  targetPrice?: number | null;
  isActive: boolean;
  createdAt: string;
  product?: {
    id: number;
    name: string;
    slug: string;
    basePrice: number;
    discount: number;
    totalStock: number;
  };
}

export const subscribeProductAlertApi = (payload: {
  productId: number;
  variantId?: number | null;
  alertType: AlertType;
  targetPrice?: number | null;
}) => axiosClient.post("/alerts/subscribe", payload);

export const getMyAlertsApi = () => axiosClient.get("/alerts/my-alerts");

export const unsubscribeAlertApi = (id: number) => axiosClient.delete(`/alerts/${id}`);
