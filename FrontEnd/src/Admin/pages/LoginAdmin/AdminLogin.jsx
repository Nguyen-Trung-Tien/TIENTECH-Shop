import { Lock as FiLock, Mail as FiMail, CheckCircle2 as FiCheckCircle } from "lucide-react";
import { FcGoogle } from "../../../components/ui/BrandIcons";
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import { loginUser, verify2faLoginApi } from "../../../api/userApi";
import { setUser } from "../../../redux/userSlice";
import { AuthShell, Button, Input } from "../../../components/ui";
import ForgotPasswordModal from "../../../components/ForgotPasswordModal/ForgotPasswordModal";
import { appConfig } from "../../../config/runtimeConfig";

const AdminLogin = () => {
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem("tientech_admin_remember_me") === "true";
  });
  const [email, setEmail] = useState(() => {
    return localStorage.getItem("tientech_admin_remember_email") || "";
  });
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [twoFactorState, setTwoFactorState] = useState({ required: false, tempToken: "" });
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation(["auth", "errors"]);

  // Handle errors redirected from Google OAuth callback
  useEffect(() => {
    const error = searchParams.get("error");
    if (error) {
      if (error === "not_admin") {
        showErrorToast(t("auth:adminLogin.oauthNotAdmin"));
      } else if (error === "account_locked") {
        showErrorToast(t("auth:adminLogin.oauthLocked"));
      } else if (error === "auth_failed") {
        showErrorToast(t("auth:adminLogin.oauthFailed"));
      } else if (error === "server_error") {
        showErrorToast(t("auth:adminLogin.oauthServerError"));
      }
      navigate("/admin/login", { replace: true });
    }
  }, [searchParams, navigate, t]);

  // Security: Proactively purge legacy stored plaintext passwords
  useEffect(() => {
    localStorage.removeItem("tientech_admin_remember_password");
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = twoFactorState.required
        ? await verify2faLoginApi(twoFactorState.tempToken, twoFactorCode.trim())
        : await loginUser(email, password);
      if (res.errCode === 0 && res.data?.requires2FA) {
        if (!["admin", "root"].includes(res.data.user?.role)) {
          showErrorToast(t("auth:adminLogin.notAdmin"));
          return;
        }
        setTwoFactorState({ required: true, tempToken: res.data.tempToken });
        showSuccessToast(t("auth:adminLogin.twoFactorPrompt"));
        return;
      }
      if (res.errCode === 0 && res.data) {
        const { user } = res.data;
        if (!["admin", "root"].includes(user.role)) {
          showErrorToast(t("auth:adminLogin.notAdmin"));
          setLoading(false);
          return;
        }

        // Save or Clear Admin Saved Login Info (Only email, NEVER password)
        if (rememberMe) {
          localStorage.setItem("tientech_admin_remember_me", "true");
          localStorage.setItem("tientech_admin_remember_email", email);
        } else {
          localStorage.removeItem("tientech_admin_remember_me");
          localStorage.removeItem("tientech_admin_remember_email");
        }
        localStorage.removeItem("tientech_admin_remember_password");

        const minimalUser = {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role,
          phone: user.phone,
          address: user.address,
        };
        dispatch(setUser({ user: minimalUser }));
        showSuccessToast(t("auth:adminLogin.success"));
        navigate("/admin/dashboard");
      } else {
        showErrorToast(res.error?.code ? res : res.errMessage, t("auth:adminLogin.failed"));
      }
    } catch (err) {
      console.error("Login error:", err);
      showErrorToast(err, t("auth:adminLogin.genericError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthShell
        variant="admin"
        badge={t("auth:adminLogin.badge")}
        bannerTitle={t("auth:adminLogin.bannerTitle")}
        bannerHighlight={t("auth:adminLogin.bannerHighlight")}
        bannerSubtitle={t("auth:adminLogin.bannerSubtitle")}
        title={t("auth:adminLogin.title")}
        subtitle={t("auth:adminLogin.subtitle")}
        formMaxWidth="max-w-md"
        maxWidth="max-w-5xl"
        backTo="/"
        backLabel={t("auth:adminLogin.backToShop")}
      >
        <form onSubmit={handleSubmit} className="space-y-5">
              {twoFactorState.required ? (
                <div className="space-y-3">
                  <Input
                    id="twoFactorCode"
                    name="twoFactorCode"
                    type="text"
                    label={t("auth:adminLogin.twoFactorLabel")}
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value)}
                    placeholder={t("auth:adminLogin.twoFactorPlaceholder")}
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
                    {t("auth:adminLogin.backToPassword")}
                  </button>
                </div>
              ) : (
              <>
              <Input
                id="email"
                name="email"
                type="email"
                label={t("auth:adminLogin.emailLabel")}
                autoComplete="email"
                placeholder={t("auth:adminLogin.emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={FiMail}
                required
              />

              <Input
                id="password"
                name="password"
                type="password"
                label={t("auth:adminLogin.passwordLabel")}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={FiLock}
                required
              />
              </>
              )}

              <div className="flex items-center justify-between py-1">
                <label className="flex items-center gap-2.5 cursor-pointer group select-none">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className="size-4.5 border-2 border-slate-300 dark:border-slate-600 rounded-md peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all"></div>
                    <FiCheckCircle className="absolute size-3.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                  </div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                    {t("auth:adminLogin.rememberMe")}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer"
                >
                  {t("auth:adminLogin.forgotPassword")}
                </button>
              </div>

              <div className="pt-2 space-y-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="xl"
                  loading={loading}
                  loadingText={t("auth:adminLogin.submitting")}
                  className="w-full"
                >
                  {t("auth:adminLogin.submit")}
                </Button>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-dark-border"></div>
                  </div>
                  <div className="relative flex justify-center text-[10px]">
                    <span className="px-3 bg-white dark:bg-dark-surface text-slate-400 font-extrabold uppercase tracking-wider">
                      {t("auth:adminLogin.orContinueWith")}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    window.location.href = `${appConfig.apiUrl}/user/auth/google?from=admin`;
                  }}
                  className="w-full h-12 rounded-2xl gap-2 text-xs font-bold normal-case tracking-normal"
                >
                  <FcGoogle size={18} />
                  <span>{t("auth:adminLogin.googleSignIn")}</span>
                </Button>
              </div>
            </form>
      </AuthShell>
      <ForgotPasswordModal
        show={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />
    </>
  );
};

export default AdminLogin;
