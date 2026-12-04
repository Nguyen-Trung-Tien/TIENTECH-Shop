import { z } from "zod";
import i18n from "../../i18n";

export const createCheckoutSchema = (t: (k: string) => string = (k) => i18n.t(`checkout:${k}`)) =>
  z.object({
    fullName: z.string().trim().min(1, t("validation.fullNameRequired")),
    phone: z
      .string()
      .trim()
      .min(1, t("validation.phoneRequired"))
      .regex(/^[0-9+\-\s]{9,15}$/, t("validation.phoneInvalid")),
    address: z.string().trim().min(1, t("validation.addressRequired")),
    note: z.string().optional(),
    paymentMethod: z.enum(["COD", "VNPAY", "PAYPAL"]).default("COD"),
  });

export const createAddressSchema = (t: (k: string) => string = (k) => i18n.t(`checkout:${k}`)) =>
  z.object({
    label: z.string().trim().optional(),
    receiverName: z.string().trim().min(1, t("validation.fullNameRequired")),
    receiverPhone: z
      .string()
      .trim()
      .min(1, t("validation.phoneRequired"))
      .regex(/^[0-9+\-\s]{9,15}$/, t("validation.phoneInvalid")),
    province: z.string().trim().min(1, t("validation.addressRequired")),
    district: z.string().trim().min(1, t("validation.addressRequired")),
    ward: z.string().trim().min(1, t("validation.addressRequired")),
    detailAddress: z.string().trim().min(1, t("validation.addressRequired")),
    isDefault: z.boolean().optional(),
  });

export const checkoutSchema = createCheckoutSchema();
export const addressSchema = createAddressSchema();
