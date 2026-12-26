import {
  User as FiUser,
  Mail as FiMail,
  Phone as FiPhone,
  Lock as FiLock,
  ArrowRight,
  Check,
  Circle,
} from "lucide-react";
import { FcGoogle } from "../../components/ui/BrandIcons";
import React, { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";

import { registerUser } from "../../api/userApi";
import { removeUser } from "../../redux/userSlice";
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
  const dispatch = useDispatch();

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
  const passwordRules = useMemo(
    () => [
      { id: "length", label: t("auth:register.pwdRuleLength"), met: passwordVal.length >= 8 },
      { id: "upper", label: t("auth:register.pwdRuleUpper"), met: /[A-Z]/.test(passwordVal) },
      { id: "lower", label: t("auth:register.pwdRuleLower"), met: /[a-z]/.test(passwordVal) },
      { id: "number", label: t("auth:register.pwdRuleNumber"), met: /\d/.test(passwordVal) },
      {
        id: "special",
        label: t("auth:register.pwdRuleSpecial"),
        met: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(passwordVal),
      },
    ],
    [passwordVal, t],
  );

  const onSubmit = async ({ username, email, phone, password }) => {
    try {
      const data = await registerUser({ username, email, phone, password });
      if (data.errCode === 0) {
        const mustVerifyOtp =
          data?.data?.requireOtp !== undefined
            ? Boolean(data.data.requireOtp)
            : data?.requireOtp !== false;
        if (!mustVerifyOtp) {
          showSuccessToast(data.errMessage, t("auth:register.success"));
          navigate("/login");
        } else {
          dispatch(removeUser());
          showSuccessToast(data.errMessage, t("auth:register.success"));
          navigate(`/verify-account?email=${encodeURIComponent(email)}`, { replace: true });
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
        <div className="space-y-3">
          {/* Instant Social Sign-Up First (Flat Linear / Vercel flow) */}
          <button
            type="button"
            onClick={() => {
              window.location.href = `${appConfig.apiUrl}/user/auth/google`;
            }}
            className="w-full h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer active:scale-[0.99]"
          >
            <FcGoogle size={18} />
            <span>{t("auth:register.googleSignUp")}</span>
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 bg-white dark:bg-[#070b14] text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {t("auth:register.orContinueWith")}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                id="username"
                type="text"
                label={t("auth:register.usernameLabel")}
                icon={FiUser}
                className="h-10 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-indigo-600/15"
                error={errors.username?.message}
                required
                {...register("username")}
              />
              <Input
                id="email"
                type="email"
                label={t("auth:register.emailLabel")}
                icon={FiMail}
                className="h-10 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-indigo-600/15"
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
              className="h-10 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-indigo-600/15"
              error={errors.phone?.message}
              required
              {...register("phone")}
            />

            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Input
                  id="password"
                  type="password"
                  label={t("auth:register.passwordLabel")}
                  icon={FiLock}
                  className="h-10 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-indigo-600/15"
                  error={errors.password?.message}
                  required
                  {...register("password")}
                />
                <Input
                  id="confirmPassword"
                  type="password"
                  label={t("auth:register.confirmPasswordLabel")}
                  icon={FiLock}
                  className="h-10 rounded-lg bg-slate-50/60 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-indigo-600/15"
                  error={errors.confirmPassword?.message}
                  required
                  {...register("confirmPassword")}
                />
              </div>

              {/* Live Password Strength Bar + Compact Checklist (Shown once user types) */}
              {passwordVal.length > 0 && (
                <div className="space-y-1.5 pt-0.5">
                  <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 rounded-full transition-colors duration-200 ${
                          strength >= level ? STRENGTH_COLOR[strength] : "bg-slate-200 dark:bg-slate-800"
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="grid grid-cols-2 gap-x-2.5 gap-y-0.5">
                    {passwordRules.map((rule) => (
                      <li
                        key={rule.id}
                        className={`flex items-center gap-1 text-[10.5px] leading-tight transition-colors ${
                          rule.met
                            ? "text-emerald-600 dark:text-emerald-400 font-medium"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        {rule.met ? (
                          <Check className="size-2.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                          <Circle className="size-2 shrink-0 opacity-70" aria-hidden="true" />
                        )}
                        <span className="min-w-0 truncate">{rule.label}</span>
                      </li>
                    ))}
                  </ul>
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
              className="w-full h-10 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm group mt-0.5"
            >
              <span>{t("auth:register.submit")}</span>
              {!isSubmitting && (
                <ArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
              )}
            </Button>
          </form>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-slate-800/80 text-center">
          <p className="text-slate-500 dark:text-slate-400 text-xs">
            {t("auth:register.hasAccount")}{" "}
            <Link
              to="/login"
              className="text-indigo-600 dark:text-blue-400 font-semibold hover:underline underline-offset-4"
            >
              {t("auth:register.loginNow")}
            </Link>
          </p>
        </div>
      </AuthShell>
    </>
  );
};

export default RegisterPage;
