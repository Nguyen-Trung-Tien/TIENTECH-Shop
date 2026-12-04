import { z } from "zod";
import i18n from "../../i18n";
import { createStrongPasswordSchema } from "../auth/schemas";

export const createProfileSchema = (
  t: (k: string) => string = (k) => i18n.t(`auth:${k}`),
) =>
  z.object({
    username: z
      .string()
      .trim()
      .min(3, t("validation.usernameMin"))
      .max(50, t("validation.usernameMin")),
    phone: z
      .string()
      .trim()
      .refine(
        (val) => !val || /^[0-9+\-\s]{9,15}$/.test(val),
        t("validation.phoneInvalid"),
      ),
    address: z.string().trim().optional(),
  });

export const createChangePasswordSchema = (
  t: (k: string) => string = (k) => i18n.t(`auth:${k}`),
) =>
  z
    .object({
      oldPassword: z.string().min(1, t("validation.oldPasswordRequired")),
      newPassword: createStrongPasswordSchema(t),
      confirmPassword: z
        .string()
        .min(1, t("validation.confirmPasswordRequired")),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("validation.passwordMismatch"),
      path: ["confirmPassword"],
    });

export const createAddressSchema = (
  t: (k: string) => string = (k) => i18n.t(`common:${k}`),
) =>
  z.object({
    fullName: z.string().trim().min(2, t("validation.required")),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{9,15}$/, i18n.t("auth:validation.phoneInvalid")),
    province: z.string().trim().min(1, t("validation.required")),
    ward: z.string().trim().min(1, t("validation.required")),
    detailAddress: z.string().trim().min(3, t("validation.required")),
    isDefault: z.boolean().default(false),
  });
