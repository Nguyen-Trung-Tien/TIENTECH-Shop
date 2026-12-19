import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Mail,
} from "lucide-react";
import { AuthShell } from "../../components/ui";
import PasswordStrengthMeter from "../../components/ForgotPasswordModal/PasswordStrengthMeter";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { resetPasswordApi, verifyResetTokenApi } from "../../api/userApi";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";

const ResetPasswordPage = () => {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = (searchParams.get("email") || "").trim();
  const token = (searchParams.get("token") || "").trim();

  const [status, setStatus] = useState("verifying"); // "verifying" | "valid" | "invalid" | "success"
  const [errorReason, setErrorReason] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!email || !token) {
      setStatus("invalid");
      setErrorReason(t("forgotPasswordModal.resetPage.missingParams"));
      return undefined;
    }

    const verifyLink = async () => {
      try {
        const res = await verifyResetTokenApi(email, token);
        if (!active) return;
        if (res.errCode === 0) {
          setStatus("valid");
        } else {
          setStatus("invalid");
          setErrorReason(res.errMessage || t("forgotPasswordModal.resetPage.invalidDesc"));
        }
      } catch (_err) {
        if (!active) return;
        setStatus("invalid");
        setErrorReason(t("forgotPasswordModal.resetPage.invalidDesc"));
      }
    };

    verifyLink();
    return () => {
      active = false;
    };
  }, [email, token, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      showWarningToast(t("forgotPasswordModal.enterPasswordsWarn"));
      return;
    }
    if (newPassword !== confirmPassword) {
      showErrorToast(t("forgotPasswordModal.passwordMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPasswordApi(email, token, newPassword);
      if (res.errCode === 0) {
        setStatus("success");
        showSuccessToast(res.errMessage, t("forgotPasswordModal.resetSuccessTitle"));
        window.setTimeout(() => {
          navigate("/login", { replace: true });
        }, 1800);
      } else {
        showErrorToast(res.errMessage, t("forgotPasswordModal.resetFail"));
      }
    } catch (err) {
      showErrorToast(err, t("forgotPasswordModal.resetConnErr"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      variant="storefront"
      title={t("forgotPasswordModal.resetPage.title")}
      subtitle={t("forgotPasswordModal.resetPage.subtitle")}
    >
      {status === "verifying" && (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
          <UnifiedSpinner size="md" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t("forgotPasswordModal.resetPage.verifying")}
          </p>
        </div>
      )}

      {status === "invalid" && (
        <div className="py-6 space-y-5 text-center">
          <div className="size-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-100 dark:border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <AlertCircle className="size-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t("forgotPasswordModal.resetPage.invalidTitle")}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm mx-auto">
              {errorReason || t("forgotPasswordModal.resetPage.invalidDesc")}
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Link
              to="/login"
              className="flex-1 h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="size-4" />
              <span>{t("forgotPasswordModal.resetPage.backToLogin")}</span>
            </Link>
          </div>
        </div>
      )}

      {status === "success" && (
        <div className="py-8 space-y-4 text-center">
          <div className="size-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-100 dark:border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t("forgotPasswordModal.resetPage.successTitle")}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {t("forgotPasswordModal.resetPage.successDesc")}
            </p>
          </div>
        </div>
      )}

      {status === "valid" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
            <Mail className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t("forgotPasswordModal.resetPage.accountLabel")}
              </span>
              <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                {email}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t("forgotPasswordModal.newPasswordLabel")}
            </label>
            <div className="relative group">
              <KeyRound className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                className="w-full h-11 pl-10 pr-11 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label={t("forgotPasswordModal.newPasswordLabel")}
              >
                {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t("forgotPasswordModal.confirmPasswordLabel")}
            </label>
            <div className="relative group">
              <KeyRound className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                className="w-full h-11 pl-10 pr-11 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label={t("forgotPasswordModal.confirmPasswordLabel")}
              >
                {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <UnifiedSpinner size="xs" variant="white" />
                <span>{t("forgotPasswordModal.processing")}</span>
              </>
            ) : (
              t("forgotPasswordModal.resetPage.submitBtn")
            )}
          </button>

          <div className="pt-2 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>{t("forgotPasswordModal.resetPage.backToLogin")}</span>
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPasswordPage;
