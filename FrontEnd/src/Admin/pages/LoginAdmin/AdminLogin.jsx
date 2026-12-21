import {
  Lock as FiLock,
  Mail as FiMail,
  CheckCircle2 as FiCheckCircle,
  ShieldCheck,
  Activity,
  ArrowLeft,
  Layers,
} from "lucide-react";
import { FcGoogle } from "../../../components/ui/BrandIcons";
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import { loginUser, verify2faLoginApi } from "../../../api/userApi";
import { setUser } from "../../../redux/userSlice";
import { Button, Input } from "../../../components/ui";
import ForgotPasswordModal from "../../../components/ForgotPasswordModal/ForgotPasswordModal";
import { appConfig } from "../../../config/runtimeConfig";
import { isStaffRole } from "../../../utils/rbac";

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
  const [twoFactorState, setTwoFactorState] = useState({
    required: false,
    tempToken: "",
  });
  const [twoFactorCode, setTwoFactorCode] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation(["auth", "errors"]);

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
        if (!isStaffRole(res.data.user?.role)) {
          showErrorToast(t("auth:adminLogin.notAdmin"));
          return;
        }
        setTwoFactorState({ required: true, tempToken: res.data.tempToken });
        showSuccessToast(t("auth:adminLogin.twoFactorPrompt"));
        return;
      }
      if (res.errCode === 0 && res.data) {
        const { user } = res.data;
        if (!isStaffRole(user?.role)) {
          showErrorToast(t("auth:adminLogin.notAdmin"));
          setLoading(false);
          return;
        }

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
          twoFactorEnabled: Boolean(user.twoFactorEnabled),
        };
        dispatch(setUser({ user: minimalUser }));
        showSuccessToast(t("auth:adminLogin.success"));
        navigate("/admin/dashboard");
      } else {
        showErrorToast(
          res.error?.code ? res : res.errMessage,
          t("auth:adminLogin.failed"),
        );
      }
    } catch (err) {
      console.error("Login error:", err);
      showErrorToast(err, t("auth:adminLogin.genericError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-admin-theme=""
      className="min-h-dvh w-full bg-[var(--adm-canvas)] text-[var(--adm-text-1)] grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Brand / Command Surface */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden flex-col justify-between p-10 xl:p-14 border-r border-[var(--adm-border)] bg-[var(--adm-rail)] adm-bg-grid">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 size-[480px] rounded-full bg-[var(--adm-accent-solid)]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 size-[380px] rounded-full bg-[var(--adm-emerald)]/8 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <span className="size-9 rounded-lg bg-[var(--adm-accent-solid)] text-white flex items-center justify-center font-mono font-black text-xs tracking-tighter">
            TT
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-[var(--adm-text-1)]">
              TienTech Console
            </p>
            <p className="text-[11px] adm-mono text-[var(--adm-text-3)]">
              {t("auth:adminLogin.badge")}
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-[11px] font-medium text-[var(--adm-accent)]">
            <span className="size-1.5 rounded-full bg-[var(--adm-emerald)]" />
            <span>Obsidian Command v2</span>
          </div>

          <h2 className="text-3xl xl:text-4xl font-semibold tracking-tight text-[var(--adm-text-1)] leading-[1.15]">
            {t("auth:adminLogin.title")}
          </h2>
          <p className="text-sm text-[var(--adm-text-2)] leading-relaxed">
            {t("auth:adminLogin.subtitle")}
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="adm-panel p-3.5 space-y-1.5">
              <ShieldCheck className="size-4 text-[var(--adm-accent)]" />
              <p className="text-xs font-semibold text-[var(--adm-text-1)]">RBAC & 2FA</p>
              <p className="text-[11px] text-[var(--adm-text-3)] adm-mono">Fail-Closed</p>
            </div>
            <div className="adm-panel p-3.5 space-y-1.5">
              <Activity className="size-4 text-[var(--adm-emerald)]" />
              <p className="text-xs font-semibold text-[var(--adm-text-1)]">Realtime</p>
              <p className="text-[11px] text-[var(--adm-text-3)] adm-mono">Live Metrics</p>
            </div>
            <div className="adm-panel p-3.5 space-y-1.5">
              <Layers className="size-4 text-[var(--adm-amber)]" />
              <p className="text-xs font-semibold text-[var(--adm-text-1)]">24 Modules</p>
              <p className="text-[11px] text-[var(--adm-text-3)] adm-mono">Ctrl+K Ready</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[11px] text-[var(--adm-text-3)] adm-mono">
          <span>TIENTECH-SHOP</span>
          <span>TLS 1.3 / AUDIT LOGGED</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col items-center justify-center p-5 sm:p-8 bg-[var(--adm-surface-0)]">
        <div className="w-full max-w-[400px] space-y-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>{t("auth:adminLogin.backToShop")}</span>
            </Link>
            <span className="lg:hidden size-7 rounded-md bg-[var(--adm-accent-solid)] text-white flex items-center justify-center font-mono font-black text-[10px]">
              TT
            </span>
          </div>

          <div className="adm-panel p-6 sm:p-7 space-y-5 shadow-[var(--adm-shadow-panel)]">
            <div className="space-y-1">
              <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.14em] adm-mono text-[var(--adm-accent)]">
                {t("auth:adminLogin.badge")}
              </span>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--adm-text-1)]">
                {twoFactorState.required
                  ? t("auth:login.twoFactorTitle")
                  : t("auth:adminLogin.title")}
              </h1>
              <p className="text-xs text-[var(--adm-text-3)]">
                {twoFactorState.required
                  ? t("auth:adminLogin.twoFactorPrompt")
                  : t("auth:adminLogin.subtitle")}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    className="text-xs font-medium text-[var(--adm-accent)] hover:underline cursor-pointer"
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

              {!twoFactorState.required && (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-2 cursor-pointer group select-none">
                    <div className="relative flex items-center justify-center">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="peer sr-only"
                      />
                      <div className="size-4 border border-[var(--adm-border-strong)] rounded bg-[var(--adm-surface-2)] peer-checked:bg-[var(--adm-accent-solid)] peer-checked:border-[var(--adm-accent-solid)] transition-colors" />
                      <FiCheckCircle className="absolute size-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                    </div>
                    <span className="text-xs font-medium text-[var(--adm-text-2)] group-hover:text-[var(--adm-text-1)] transition-colors">
                      {t("auth:adminLogin.rememberMe")}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-xs font-medium text-[var(--adm-accent)] hover:underline cursor-pointer"
                  >
                    {t("auth:adminLogin.forgotPassword")}
                  </button>
                </div>
              )}

              <div className="pt-1 space-y-3">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={loading}
                  loadingText={t("auth:adminLogin.submitting")}
                  className="w-full h-10 rounded-lg font-medium bg-[var(--adm-accent-solid)] hover:bg-[var(--adm-accent-hover)] text-white border-0"
                >
                  {twoFactorState.required
                    ? t("auth:login.verify2fa")
                    : t("auth:adminLogin.submit")}
                </Button>

                {!twoFactorState.required && (
                  <>
                    <div className="relative my-2">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-[var(--adm-border)]" />
                      </div>
                      <div className="relative flex justify-center text-[10px]">
                        <span className="px-2.5 bg-[var(--adm-surface-1)] text-[var(--adm-text-3)] font-medium uppercase tracking-wider">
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
                      className="w-full h-10 rounded-lg gap-2 text-xs font-medium normal-case tracking-normal border-[var(--adm-border)] bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] text-[var(--adm-text-1)]"
                    >
                      <FcGoogle className="size-4 shrink-0" />
                      <span>{t("auth:adminLogin.googleSignIn")}</span>
                    </Button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        show={showForgotModal}
        onClose={() => setShowForgotModal(false)}
      />
    </div>
  );
};

export default AdminLogin;
