import axiosClient from "../../utils/axiosClient";

export interface WarrantyLookupResult {
  id: number;
  serialOrImei: string;
  orderCode?: string;
  maskedPhone?: string;
  warrantyMonths: number;
  activatedAt?: string;
  expiresAt?: string;
  daysRemaining: number;
  status: "active" | "expired" | "in_repair" | "replaced" | "void";
  product?: {
    id: number;
    name: string;
    slug: string;
    image?: string;
  };
  claimHistory?: Array<{
    action: string;
    note: string;
    at: string;
  }>;
}

export const lookupWarrantyApi = (serial: string) =>
  axiosClient.get(`/warranty/lookup/${encodeURIComponent(serial.trim())}`);

export const getMyWarrantiesApi = () => axiosClient.get("/warranty/my-warranties");

export const registerWarrantyApi = (payload: {
  orderItemId: number;
  serialOrImei: string;
  warrantyMonths?: number;
}) => axiosClient.post("/warranty/register", payload);

export const updateWarrantyClaimApi = (
  id: number,
  payload: { status?: string; note: string }
) => axiosClient.put(`/warranty/${id}/claim`, payload);

export const requestWarrantyClaimApi = (
  id: number,
  payload: { note: string; issueImages?: string[] }
) => axiosClient.post(`/warranty/${id}/request-claim`, payload);
