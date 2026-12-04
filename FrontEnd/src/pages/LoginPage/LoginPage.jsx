import { Mail as FiMail, Lock as FiLock, User as FiUser, CheckCircle2 as FiCheckCircle } from "lucide-react";
import { FcGoogle } from "../../components/ui/BrandIcons";
import React, { useState, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";

import { loginUser, verify2faLoginApi } from "../../api/userApi";
import { setUser } from "../../redux/userSlice";
import ForgotPasswordModal from "../../components/ForgotPasswordModal/ForgotPasswordModal";
import { AuthShell, Button, Input } from "../../components/ui";
import { appConfig } from "../../config/runtimeConfig";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { createLoginSchema } from "../../features/auth/schemas";

const LoginPage = () => {
  const { t } = useTranslation(["auth", "common"]);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [twoFactorState, setTwoFactorState] = useState({ required: false, tempToken: "" });
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorSubmitting, setTwoFactorSubmitting] = useState(false);

  const schema = useMemo(() => createLoginSchema((k) => t(`auth:${k}`)), [t]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      email: localStorage.getItem("tientech_remember_email") || "",
      password: "",
      rememberMe: localStorage.getItem("tientech_remember_me") === "true",
    },
  });

  const rememberMe = watch("rememberMe");

  // Security: Purge legacy stored passwords
  useEffect(() => {
    localStorage.removeItem("tientech_remember_password");
  }, []);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();

  const getSafeRedirect = () => {
    const redirectParam = searchParams.get("redirect");
    if (redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//")) {
      return redirectParam;
    }
    const fromPath = location.state?.from?.pathname;
    if (fromPath && fromPath.startsWith("/") && !fromPath.startsWith("//")) {
      return `${fromPath}${location.state?.from?.search || ""}`;
    }
    return "/";
  };

  const handleLoginSuccess = (res, email) => {
    if (rememberMe && email) {
      localStorage.setItem("tientech_remember_me", "true");
      localStorage.setItem("tientech_remember_email", email);
    } else {
      localStorage.removeItem("tientech_remember_me");
      localStorage.removeItem("tientech_remember_email");
    }
    localStorage.removeItem("tientech_remember_password");

    const { user } = res.data;
    const minimalUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      phone: user.phone,
      address: user.address,
      avatar: user.avatar,
      points: Number(user.points || 0),
      rank: user.rank || "Bronze",
    };
    dispatch(setUser({ user: minimalUser }));
    try {
      sessionStorage.removeItem("tientech_post_login_redirect");
    } catch {
      // Ignore storage error
    }
    showSuccessToast(res.errMessage, t("auth:login.success"));
    navigate(getSafeRedirect(), { replace: true });
  };

  const onSubmitLogin = async (values) => {
    try {
      const res = await loginUser(values.email, values.password);

      if (res.errCode === 0 && res.data?.requires2FA) {
        setTwoFactorState({ required: true, tempToken: res.data.tempToken });
        showSuccessToast(null, t("auth:login.twoFactorSubtitle"));
        return;
      }

      if (res.errCode === 0 && res.data) {
        handleLoginSuccess(res, values.email);
      } else {
        showErrorToast(res);
      }
    } catch (err) {
      showErrorToast(err);
    }
  };

  const onSubmitTwoFactor = async (e) => {
    e.preventDefault();
    if (!twoFactorCode.trim()) {
      showErrorToast(t("auth:validation.otpRequired"));
      return;
    }
    setTwoFactorSubmitting(true);
    try {
      const res = await verify2faLoginApi(twoFactorState.tempToken, twoFactorCode.trim());
      if (res.errCode === 0 && res.data) {
        handleLoginSuccess(res, watch("email"));
      } else {
        showErrorToast(res);
      }
    } catch (err) {
      showErrorToast(err);
    } finally {
      setTwoFactorSubmitting(false);
    }
  };

  const busy = isSubmitting || twoFactorSubmitting;

  return (
    <>
      <AuthShell
        variant="user"
        bannerTitle={t("auth:login.title")}
        bannerHighlight=""
        bannerSubtitle={t("auth:login.subtitle")}
        title={twoFactorState.required ? t("auth:login.twoFactorTitle") : t("auth:login.title")}
        subtitle={
          twoFactorState.required
            ? t("auth:login.twoFactorSubtitle")
            : t("auth:login.subtitle")
        }
        formMaxWidth="max-w-[360px]"
      >
        {twoFactorState.required ? (
          <form onSubmit={onSubmitTwoFactor} className="space-y-4">
            <Input
              id="twoFactorCode"
              type="text"
              label={t("auth:login.twoFactorLabel")}
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              placeholder={t("auth:login.twoFactorPlaceholder")}
              required
            />
            <button
              type="button"
              onClick={() => {
                setTwoFactorState({ required: false, tempToken: "" });
                setTwoFactorCode("");
              }}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {t("auth:login.backToLogin")}
            </button>
            <Button
              type="submit"
              variant="primary"
              size="xl"
              loading={busy}
              disabled={busy}
              loadingText={t("auth:login.submitting")}
              icon={FiUser}
              className="w-full"
            >
              {t("auth:login.verify2fa")}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSubmit(onSubmitLogin)} noValidate className="space-y-1">
            <div className="space-y-4 mb-4">
              <Input
                id="email"
                type="email"
                label={t("auth:login.emailLabel")}
                placeholder={t("auth:login.emailPlaceholder")}
                autoComplete="email"
                icon={FiMail}
                error={errors.email?.message}
                required
                {...register("email")}
              />

              <Input
                id="password"
                type="password"
                label={t("auth:login.passwordLabel")}
                placeholder={t("auth:login.passwordPlaceholder")}
                autoComplete="current-password"
                icon={FiLock}
                error={errors.password?.message}
                required
                {...register("password")}
              />
            </div>

            <div className="flex items-center justify-between mb-6 py-1">
              <label className="flex items-center gap-2 cursor-pointer group select-none">
                <div className="relative flex items-center justify-center">
                  <input
                    type="checkbox"
                    id="rememberMe"
                    checked={Boolean(rememberMe)}
                    onChange={(e) => setValue("rememberMe", e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="size-4 border-2 border-slate-300 dark:border-slate-600 rounded-md peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all" />
                  <FiCheckCircle className="absolute size-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                  {t("auth:login.rememberMe")}
                </span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                {t("auth:login.forgotPassword")}
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="xl"
              loading={busy}
              disabled={busy}
              loadingText={t("auth:login.submitting")}
              icon={FiUser}
              className="w-full"
            >
              {t("auth:login.submit")}
            </Button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <div className="relative flex justify-center text-[10px]">
                <span className="px-3 bg-white dark:bg-slate-900 text-slate-400 font-extrabold uppercase tracking-wider">
                  {t("auth:login.orContinueWith")}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                try {
                  const redirectTarget = getSafeRedirect();
                  if (redirectTarget && redirectTarget !== "/") {
                    sessionStorage.setItem("tientech_post_login_redirect", redirectTarget);
                  } else {
                    sessionStorage.removeItem("tientech_post_login_redirect");
                  }
                } catch {
                  // Ignore storage errors
                }
                window.location.href = `${appConfig.apiUrl}/user/auth/google`;
              }}
              className="w-full h-12 rounded-2xl gap-2 text-xs font-bold normal-case tracking-normal"
            >
              <FcGoogle size={18} />
              <span>{t("auth:login.googleSignIn")}</span>
            </Button>
          </form>
        )}

        <p className="text-center mt-6 text-slate-500 dark:text-slate-400 text-xs font-medium">
          {t("auth:login.noAccount")}{" "}
          <Link
            to="/register"
            className="text-blue-600 dark:text-blue-400 font-bold hover:underline underline-offset-4"
          >
            {t("auth:login.registerNow")}
          </Link>
        </p>
      </AuthShell>

      <ForgotPasswordModal
        show={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />
    </>
  );
};

export default LoginPage;
