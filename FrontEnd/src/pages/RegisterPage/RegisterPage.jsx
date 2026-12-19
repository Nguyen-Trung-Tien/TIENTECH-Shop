import {
  User as FiUser,
  Mail as FiMail,
  Phone as FiPhone,
  Lock as FiLock,
  ArrowRight,
} from "lucide-react";
import { FcGoogle } from "../../components/ui/BrandIcons";
import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";

import { registerUser } from "../../api/userApi";
import BrandLoader from "../../components/Loading/BrandLoader";
import { AuthShell, Button, Input } from "../../components/ui";
import { appConfig } from "../../config/runtimeConfig";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { createRegisterSchema } from "../../features/auth/schemas";

const computePasswordStrength = (pwd = "") => {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  return score;
};

const STRENGTH_COLOR = [
  "bg-slate-200 dark:bg-slate-700",
  "bg-rose-500",
  "bg-amber-500",
  "bg-blue-500",
  "bg-emerald-500",
];

const RegisterPage = () => {
  const { t } = useTranslation(["auth", "common"]);
  const navigate = useNavigate();

  const schema = useMemo(() => createRegisterSchema((k) => t(`auth:${k}`)), [t]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    resolver: zodResolver(schema),
    defaultValues: {
      username: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const passwordVal = watch("password") || "";
  const strength = useMemo(() => computePasswordStrength(passwordVal), [passwordVal]);

  const onSubmit = async ({ username, email, phone, password }) => {
    try {
      const data = await registerUser({ username, email, phone, password });
      if (data.errCode === 0) {
        if (data.requireOtp === false) {
          showSuccessToast(data.errMessage, t("auth:register.success"));
          navigate("/login");
        } else {
          showSuccessToast(data.errMessage, t("auth:register.success"));
          navigate(`/verify-account?email=${encodeURIComponent(email)}`);
        }
      } else {
        showErrorToast(data);
      }
    } catch (err) {
      showErrorToast(err);
    }
  };

  return (
    <>
      {isSubmitting && <BrandLoader fullScreen size="lg" />}
      <AuthShell
        variant="storefront"
        activeAuthTab="register"
        title={t("auth:register.title")}
        subtitle={t("auth:register.subtitle")}
        maxWidth="max-w-[440px]"
      >
        <div className="space-y-4">
          {/* Instant Social Sign-Up First */}
          <button
            type="button"
            onClick={() => {
              window.location.href = `${appConfig.apiUrl}/user/auth/google`;
            }}
            className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.99]"
          >
            <FcGoogle size={18} />
            <span>{t("auth:register.googleSignUp")}</span>
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200/80 dark:border-slate-700/80" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 bg-white dark:bg-[#0f172a] text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {t("auth:register.orContinueWith")}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="username"
                type="text"
                label={t("auth:register.usernameLabel")}
                icon={FiUser}
                error={errors.username?.message}
                required
                {...register("username")}
              />
              <Input
                id="email"
                type="email"
                label={t("auth:register.emailLabel")}
                icon={FiMail}
                error={errors.email?.message}
                required
                {...register("email")}
              />
            </div>

            <Input
              id="phone"
              type="text"
              label={t("auth:register.phoneLabel")}
              icon={FiPhone}
              error={errors.phone?.message}
              required
              {...register("phone")}
            />

            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="password"
                  type="password"
                  label={t("auth:register.passwordLabel")}
                  icon={FiLock}
                  error={errors.password?.message}
                  required
                  {...register("password")}
                />
                <Input
                  id="confirmPassword"
                  type="password"
                  label={t("auth:register.confirmPasswordLabel")}
                  icon={FiLock}
                  error={errors.confirmPassword?.message}
                  required
                  {...register("confirmPassword")}
                />
              </div>

              {/* Clean Live Password Strength Bar */}
              {passwordVal.length > 0 && (
                <div className="grid grid-cols-4 gap-1.5 pt-0.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1 rounded-full transition-colors duration-200 ${
                        strength >= level ? STRENGTH_COLOR[strength] : "bg-slate-200 dark:bg-slate-700"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              disabled={isSubmitting}
              loadingText={t("auth:register.submitting")}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 font-semibold text-sm flex items-center justify-center gap-2 group mt-1"
            >
              <span>{t("auth:register.submit")}</span>
              {!isSubmitting && (
                <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
              )}
            </Button>
          </form>
        </div>

        <p className="text-center mt-6 text-slate-500 dark:text-slate-400 text-xs">
          {t("auth:register.hasAccount")}{" "}
          <Link
            to="/login"
            className="text-blue-600 dark:text-blue-400 font-semibold hover:underline underline-offset-4"
          >
            {t("auth:register.loginNow")}
          </Link>
        </p>
      </AuthShell>
    </>
  );
};

export default RegisterPage;
