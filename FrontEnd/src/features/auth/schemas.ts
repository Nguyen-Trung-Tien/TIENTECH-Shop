import { z } from "zod";
import i18n from "../../i18n";

export const createLoginSchema = (t: (k: string) => string = (k) => i18n.t(`auth:${k}`)) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t("validation.emailRequired"))
      .email(t("validation.emailInvalid")),
    password: z.string().min(1, t("validation.passwordRequired")),
    rememberMe: z.boolean().optional(),
  });

export const createTwoFactorSchema = (t: (k: string) => string = (k) => i18n.t(`auth:${k}`)) =>
  z.object({
    code: z.string().trim().min(1, t("validation.otpRequired")),
  });

export const createRegisterSchema = (t: (k: string) => string = (k) => i18n.t(`auth:${k}`)) =>
  z
    .object({
      username: z.string().trim().min(2, t("validation.usernameMin")),
      email: z
        .string()
        .trim()
        .min(1, t("validation.emailRequired"))
        .email(t("validation.emailInvalid")),
      phone: z
        .string()
        .trim()
        .regex(/^[0-9+\-\s]{9,15}$/, t("validation.phoneInvalid")),
      password: z.string().min(8, t("validation.passwordMin")),
      confirmPassword: z
        .string()
        .min(1, t("validation.confirmPasswordRequired")),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordMismatch"),
      path: ["confirmPassword"],
    });

export const loginSchema = createLoginSchema();
export const registerSchema = createRegisterSchema();
