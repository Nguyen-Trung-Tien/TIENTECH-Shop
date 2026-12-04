import {
  Eye as FiEye,
  EyeOff as FiEyeOff,
  User as FiUser,
  Mail as FiMail,
  Phone as FiPhone,
  Lock as FiLock,
  UserPlus as FiUserPlus,
} from "lucide-react";
import { FcGoogle } from "../../components/ui/BrandIcons";
import React, { useState, useMemo } from "react";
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

const RegisterPage = () => {
  const { t } = useTranslation(["auth", "common"]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  const schema = useMemo(() => createRegisterSchema((k) => t(`auth:${k}`)), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      username: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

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
        variant="user"
        bannerTitle={t("auth:register.title")}
        bannerHighlight=""
        bannerSubtitle={t("auth:register.subtitle")}
        title={t("auth:register.title")}
        subtitle={t("auth:register.subtitle")}
        formMaxWidth="max-w-[440px]"
      >
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                label={t("auth:register.passwordLabel")}
                icon={FiLock}
                error={errors.password?.message}
                required
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={t("auth:register.passwordLabel")}
                className="absolute right-3 top-9 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                label={t("auth:register.confirmPasswordLabel")}
                icon={FiLock}
                error={errors.confirmPassword?.message}
                required
                {...register("confirmPassword")}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={t("auth:register.confirmPasswordLabel")}
                className="absolute right-3 top-9 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                {showConfirm ? <FiEyeOff size={16} /> : <FiEye size={16} />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="xl"
            loading={isSubmitting}
            disabled={isSubmitting}
            loadingText={t("auth:register.submitting")}
            icon={FiUserPlus}
            className="w-full mt-2"
          >
            {t("auth:register.submit")}
          </Button>

          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-[10px]">
              <span className="px-3 bg-white dark:bg-slate-900 text-slate-400 font-extrabold uppercase tracking-wider">
                {t("auth:register.orContinueWith")}
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => {
              window.location.href = `${appConfig.apiUrl}/user/auth/google`;
            }}
            className="w-full h-12 rounded-2xl gap-2 text-xs font-bold normal-case tracking-normal"
          >
            <FcGoogle size={18} />
            <span>{t("auth:register.googleSignUp")}</span>
          </Button>
        </form>

        <p className="text-center mt-6 text-slate-500 dark:text-slate-400 text-xs font-medium">
          {t("auth:register.hasAccount")}{" "}
          <Link
            to="/login"
            className="text-blue-600 dark:text-blue-400 font-bold hover:underline underline-offset-4"
          >
            {t("auth:register.loginNow")}
          </Link>
        </p>
      </AuthShell>
    </>
  );
};

export default RegisterPage;
