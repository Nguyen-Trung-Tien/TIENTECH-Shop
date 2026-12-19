import React, { useEffect, useState } from "react";
import {
  Mail,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  Eye,
  EyeOff,
  Clock,
  Headphones,
  ArrowLeft,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../utils/toastHelper";
import { Modal } from "../ui";
import { FcGoogle } from "../ui/BrandIcons";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import PasswordStrengthMeter from "./PasswordStrengthMeter";
import { appConfig } from "../../config/runtimeConfig";
import {
  forgotPasswordApi,
  resetPasswordApi,
  resetPasswordWithBackupCodeApi,
  verifyResetTokenApi,
} from "../../api/userApi";

const OTP_EXPIRY_SECONDS = 15 * 60;
const RESEND_COOLDOWN_SECONDS = 60;

const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const ForgotPasswordModal = ({ show, onClose, onOpenAccountSupport }) => {
  const { t } = useTranslation("auth");
  const [activeTab, setActiveTab] = useState("email"); // "email" | "backup" | "other"
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Email OTP state
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [expirySeconds, setExpirySeconds] = useState(0);
  const [resendSeconds, setResendSeconds] = useState(0);

  // 2FA Backup Code state
  const [backupEmail, setBackupEmail] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [backupNewPassword, setBackupNewPassword] = useState("");
  const [backupConfirmPassword, setBackupConfirmPassword] = useState("");

  useEffect(() => {
    if (!show || (expirySeconds <= 0 && resendSeconds <= 0)) return undefined;
    const timer = window.setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [show, expirySeconds, resendSeconds]);

  const resetAll = () => {
    setActiveTab("email");
    setStep(1);
    setLoading(false);
    setEmail("");
    setToken("");
    setNewPassword("");
    setConfirmPassword("");
    setExpirySeconds(0);
    setResendSeconds(0);
    setBackupEmail("");
    setBackupCode("");
    setBackupNewPassword("");
    setBackupConfirmPassword("");
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleSendEmail = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      showWarningToast(t("forgotPasswordModal.enterEmailWarn"));
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPasswordApi(cleanEmail);
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("forgotPasswordModal.otpSentTitle"));
        setStep(2);
        setExpirySeconds(OTP_EXPIRY_SECONDS);
        setResendSeconds(RESEND_COOLDOWN_SECONDS);
      } else {
        showErrorToast(res.errMessage, t("forgotPasswordModal.otpSendFail"));
      }
    } catch (err) {
      showErrorToast(err, t("forgotPasswordModal.otpSendConnErr"));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyToken = async () => {
    if (!token.trim()) {
      showWarningToast(t("forgotPasswordModal.enterOtpWarn"));
      return;
    }
    if (expirySeconds === 0 && step === 2) {
      showWarningToast(t("forgotPasswordModal.tokenExpired"));
      return;
    }
    setLoading(true);
    try {
      const res = await verifyResetTokenApi(email.trim(), token.trim());
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("forgotPasswordModal.otpVerifiedTitle"));
        setStep(3);
      } else {
        showErrorToast(res.errMessage, t("forgotPasswordModal.otpInvalid"));
      }
    } catch (err) {
      showErrorToast(err, t("forgotPasswordModal.otpVerifyConnErr"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) {
      showWarningToast(t("forgotPasswordModal.enterPasswordsWarn"));
      return;
    }
    if (newPassword !== confirmPassword) {
      showErrorToast(t("forgotPasswordModal.passwordMismatch"));
      return;
    }
    setLoading(true);
    try {
      const res = await resetPasswordApi(email.trim(), token.trim(), newPassword);
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("forgotPasswordModal.resetSuccessTitle"));
        handleClose();
      } else {
        showErrorToast(res.errMessage, t("forgotPasswordModal.resetFail"));
      }
    } catch (err) {
      showErrorToast(err, t("forgotPasswordModal.resetConnErr"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetWithBackupCode = async () => {
    const cleanEmail = backupEmail.trim();
    const cleanCode = backupCode.trim().toUpperCase();
    if (!cleanEmail || !cleanCode || !backupNewPassword || !backupConfirmPassword) {
      showWarningToast(t("forgotPasswordModal.backupCodeWarn"));
      return;
    }
    if (backupNewPassword !== backupConfirmPassword) {
      showErrorToast(t("forgotPasswordModal.passwordMismatch"));
      return;
    }
    setLoading(true);
    try {
      const res = await resetPasswordWithBackupCodeApi(
        cleanEmail,
        cleanCode,
        backupNewPassword
      );
      if (res.errCode === 0) {
        const remaining = res.data?.remainingBackupCodes;
        const subtitle =
          typeof remaining === "number"
            ? t("forgotPasswordModal.backupRemainingHint", { count: remaining })
            : undefined;
        showSuccessToast(
          subtitle || res.errMessage,
          t("forgotPasswordModal.backupSuccessTitle")
        );
        handleClose();
      } else {
        showErrorToast(res.errMessage, t("forgotPasswordModal.backupFail"));
      }
    } catch (err) {
      showErrorToast(err, t("forgotPasswordModal.backupFail"));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleShortcut = () => {
    window.location.href = `${appConfig.apiUrl}/user/auth/google`;
  };

  if (!show) return null;

  const tabs = [
    { id: "email", label: t("forgotPasswordModal.emailTab"), icon: Mail },
    { id: "backup", label: t("forgotPasswordModal.backupTab"), icon: ShieldCheck },
    { id: "other", label: t("forgotPasswordModal.otherTab"), icon: Headphones },
  ];

  const headerTitle =
    activeTab === "backup"
      ? t("forgotPasswordModal.backupTab")
      : activeTab === "other"
        ? t("forgotPasswordModal.otherTab")
        : step === 1
          ? t("forgotPasswordModal.step1Title")
          : step === 2
            ? t("forgotPasswordModal.step2Title")
            : t("forgotPasswordModal.step3Title");

  return (
    <Modal
      isOpen={show}
      onClose={handleClose}
      title={
        <div className="flex items-center gap-3">
          <div className="size-10 bg-blue-50 dark:bg-blue-500/15 border border-blue-100 dark:border-blue-500/20 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400">
            {activeTab === "backup" ? (
              <ShieldCheck size={20} />
            ) : activeTab === "other" ? (
              <Headphones size={20} />
            ) : step === 1 ? (
              <Mail size={20} />
            ) : step === 2 ? (
              <ShieldCheck size={20} />
            ) : (
              <KeyRound size={20} />
            )}
          </div>
          <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            {headerTitle}
          </span>
        </div>
      }
      size="lg"
      showClose={true}
      loading={loading}
      loadingMessage={t("forgotPasswordModal.loadingMessage")}
    >
      {/* Clean Segmented Method Switcher */}
      <div
        role="tablist"
        aria-label={t("forgotPasswordModal.step1Title")}
        className="grid grid-cols-3 gap-1 p-1 mb-4 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={loading}
              onClick={() => setActiveTab(tab.id)}
              className={`h-8.5 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isActive
                  ? "bg-white dark:bg-[#111c33] text-indigo-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="min-w-0">
        <AnimatePresence mode="wait">
          <Motion.div
            key={`${activeTab}-${activeTab === "email" ? step : "main"}`}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.16 }}
          >
            {/* TAB 1: EMAIL OTP + MAGIC LINK */}
            {activeTab === "email" && step === 1 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("forgotPasswordModal.step1Desc")}
                </p>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("forgotPasswordModal.emailLabel")}
                  </label>
                  <div className="relative group">
                    <Mail className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-blue-400 transition-colors" />
                    <input
                      type="email"
                      placeholder="name@example.com"
                      autoComplete="email"
                      className="w-full h-10 pl-10 pr-4 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-indigo-600/15 outline-none transition-all"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-indigo-50/70 dark:bg-blue-500/10 border border-indigo-100 dark:border-blue-500/20">
                  <CheckCircle2 className="size-4 text-indigo-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-indigo-900 dark:text-blue-200 leading-snug">
                    {t("forgotPasswordModal.magicLinkHint")}
                  </p>
                </div>
              </div>
            )}

            {activeTab === "email" && step === 2 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("forgotPasswordModal.step2DescPrefix")}{" "}
                  <strong className="text-indigo-600 dark:text-blue-400 font-semibold">
                    {email}
                  </strong>
                  . {t("forgotPasswordModal.step2DescSuffix")}
                </p>

                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Clock className="size-3.5 text-indigo-600 dark:text-blue-400" />
                    <span className={expirySeconds === 0 ? "text-rose-600 dark:text-rose-400 font-semibold" : "tabular-nums"}>
                      {expirySeconds > 0
                        ? t("forgotPasswordModal.expiryLabel", {
                            time: formatCountdown(expirySeconds),
                          })
                        : t("forgotPasswordModal.tokenExpired")}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={loading || resendSeconds > 0}
                    onClick={handleSendEmail}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-blue-400 hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <RefreshCw className={`size-3 ${loading ? "animate-spin" : ""}`} />
                    {resendSeconds > 0
                      ? t("forgotPasswordModal.resendCooldown", { seconds: resendSeconds })
                      : t("forgotPasswordModal.resendBtn")}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t("forgotPasswordModal.otpLabel")}
                  </label>
                  <div className="relative group">
                    <ShieldCheck className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-blue-400 transition-colors" />
                    <input
                      placeholder={t("forgotPasswordModal.otpPlaceholder")}
                      className="w-full h-10 pl-10 pr-4 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono tracking-wide text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:font-sans focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-indigo-600/15 outline-none transition-all"
                      value={token}
                      onChange={(e) => setToken(e.target.value.trim())}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === "email" && step === 3 && (
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300">
                  {t("forgotPasswordModal.step3Desc")}
                </p>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <PasswordField
                      label={t("forgotPasswordModal.newPasswordLabel")}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <PasswordField
                      label={t("forgotPasswordModal.confirmPasswordLabel")}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <PasswordStrengthMeter password={newPassword} />
                </div>
              </div>
            )}

            {/* TAB 2: 2FA BACKUP RECOVERY CODE (Compact 2-column grid — 0 scroll) */}
            {activeTab === "backup" && (
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-snug">
                  {t("forgotPasswordModal.backupDesc")}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("forgotPasswordModal.emailLabel")}
                    </label>
                    <div className="relative group">
                      <Mail className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-blue-400 transition-colors" />
                      <input
                        type="email"
                        name="backup-email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        className="w-full h-10 pl-10 pr-3.5 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-indigo-600/15 outline-none transition-all"
                        value={backupEmail}
                        onChange={(e) => setBackupEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t("forgotPasswordModal.backupCodeLabel")}
                    </label>
                    <div className="relative group">
                      <Lock className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-blue-400 transition-colors" />
                      <input
                        name="backup-code"
                        autoComplete="one-time-code"
                        placeholder={t("forgotPasswordModal.backupCodePlaceholder")}
                        className="w-full h-10 pl-10 pr-3.5 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-mono uppercase tracking-widest text-slate-900 dark:text-white placeholder:text-slate-400 placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-indigo-600/15 outline-none transition-all"
                        value={backupCode}
                        onChange={(e) => setBackupCode(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <PasswordField
                      label={t("forgotPasswordModal.newPasswordLabel")}
                      value={backupNewPassword}
                      onChange={(e) => setBackupNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                    <PasswordField
                      label={t("forgotPasswordModal.confirmPasswordLabel")}
                      value={backupConfirmPassword}
                      onChange={(e) => setBackupConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </div>
                  <PasswordStrengthMeter password={backupNewPassword} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("forgotPasswordModal.backupSingleUseNote")}
                </p>
              </div>
            )}

            {/* TAB 3: OTHER FALLBACKS (GOOGLE & ADMIN SUPPORT) */}
            {activeTab === "other" && (
              <div className="space-y-2.5">
                <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-snug">
                  {t("forgotPasswordModal.otherDesc")}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col justify-between gap-3">
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                        {t("forgotPasswordModal.googleShortcutTitle")}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                        {t("forgotPasswordModal.googleShortcutDesc")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGoogleShortcut}
                      className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#111c33] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FcGoogle size={16} />
                      <span>{t("forgotPasswordModal.googleShortcutBtn")}</span>
                    </button>
                  </div>

                  {typeof onOpenAccountSupport === "function" && (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col justify-between gap-3">
                      <div>
                        <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          {t("forgotPasswordModal.adminSupportTitle")}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                          {t("forgotPasswordModal.adminSupportDesc")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onOpenAccountSupport();
                        }}
                        className="w-full h-10 px-3 rounded-lg bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-semibold text-white dark:text-slate-900 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Headphones className="size-3.5" />
                        <span>{t("forgotPasswordModal.adminSupportBtn")}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </Motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Actions for Email OTP & 2FA Backup Code tabs */}
      {activeTab !== "other" && (
        <div className="flex gap-3 mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
          {activeTab === "email" && step > 1 && (
            <button
              type="button"
              disabled={loading}
              onClick={() => setStep(step - 1)}
              className="flex-1 h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <ArrowLeft className="size-4" />
              <span>{t("forgotPasswordModal.backBtn")}</span>
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={
              activeTab === "backup"
                ? handleResetWithBackupCode
                : step === 1
                  ? handleSendEmail
                  : step === 2
                    ? handleVerifyToken
                    : handleResetPassword
            }
            className="flex-[2] h-10 px-5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
          >
            {loading ? (
              <>
                <UnifiedSpinner size="xs" variant="white" />
                <span>{t("forgotPasswordModal.processing")}</span>
              </>
            ) : activeTab === "backup" ? (
              t("forgotPasswordModal.resetPasswordBtn")
            ) : step === 1 ? (
              t("forgotPasswordModal.sendOtpBtn")
            ) : step === 2 ? (
              t("forgotPasswordModal.verifyOtpBtn")
            ) : (
              t("forgotPasswordModal.resetPasswordBtn")
            )}
          </button>
        </div>
      )}
    </Modal>
  );
};

const PasswordField = ({ label, value, onChange, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5 min-w-0">
      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
        {label}
      </label>
      <div className="relative group">
        <KeyRound className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 dark:group-focus-within:text-blue-400 transition-colors" />
        <input
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          className="w-full h-10 pl-10 pr-10 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-600 dark:focus:border-blue-400 focus:ring-2 focus:ring-indigo-600/15 outline-none transition-all"
          value={value}
          onChange={onChange}
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={label}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
