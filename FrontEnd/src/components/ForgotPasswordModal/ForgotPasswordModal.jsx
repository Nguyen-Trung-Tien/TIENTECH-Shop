import { Mail as FiMail, Shield as FiShield, KeyRound as FiKey, RefreshCw as FiRefreshCw, Eye as FiEye, EyeOff as FiEyeOff } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../utils/toastHelper";
import { m as Motion, AnimatePresence } from "framer-motion";
import { Modal, Button } from "../ui";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import {
  forgotPasswordApi,
  resetPasswordApi,
  verifyResetTokenApi,
} from "../../api/userApi";

const ForgotPasswordModal = ({ show, onClose, onOpenAccountSupport }) => {
  const { t } = useTranslation("auth");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const resetAll = () => {
    setStep(1);
    setLoading(false);
    setEmail("");
    setToken("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleSendEmail = async () => {
    if (!email) {
      showWarningToast(t("forgotPasswordModal.enterEmailWarn"));
      return;
    }
    setLoading(true);
    try {
      const res = await forgotPasswordApi(email);
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("forgotPasswordModal.otpSentTitle"));
        setStep(2);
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
    if (!token) {
      showWarningToast(t("forgotPasswordModal.enterOtpWarn"));
      return;
    }
    setLoading(true);
    try {
      const res = await verifyResetTokenApi(email, token);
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
      const res = await resetPasswordApi(email, token, newPassword);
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

  if (!show) return null;

  return (
    <Modal
      isOpen={show}
      onClose={handleClose}
      title={
        <div className="flex items-center gap-3">
          <div className="size-10 bg-blue-100 dark:bg-blue-900/40 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400">
            {step === 1 && <FiMail size={20} />}
            {step === 2 && <FiShield size={20} />}
            {step === 3 && <FiKey size={20} />}
          </div>
          <span className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {step === 1 && t("forgotPasswordModal.step1Title")}
            {step === 2 && t("forgotPasswordModal.step2Title")}
            {step === 3 && t("forgotPasswordModal.step3Title")}
          </span>
        </div>
      }
      size="md"
      showClose={true}
      loading={loading}
      loadingMessage={t("forgotPasswordModal.loadingMessage")}
    >
      <div className="min-h-[180px]">
        <AnimatePresence mode="wait">
          <Motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm font-medium leading-relaxed">
                  {t("forgotPasswordModal.step1Desc")}
                </p>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">
                    {t("forgotPasswordModal.emailLabel")}
                  </label>
                  <div className="relative group">
                    <FiMail className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      type="email"
                      placeholder="name@example.com"
                      className="w-full h-12 pl-11 pr-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition-all"
                      value={email}
                      onChange={(e) => setEmail(e.target.value.trim())}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm font-medium leading-relaxed">
                  {t("forgotPasswordModal.step2DescPrefix")}{" "}
                  <strong className="text-blue-600 dark:text-blue-400 font-bold">{email}</strong>.
                  {t("forgotPasswordModal.step2DescSuffix")}
                </p>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">
                    {t("forgotPasswordModal.otpLabel")}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1 group">
                      <FiShield className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                      <input
                        placeholder={t("forgotPasswordModal.otpPlaceholder")}
                        className="w-full h-12 pl-11 pr-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-bold tracking-widest text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition-all"
                        value={token}
                        onChange={(e) => setToken(e.target.value.trim())}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="icon"
                      className="shrink-0 size-12 rounded-2xl"
                      onClick={handleSendEmail}
                      loading={loading}
                      icon={FiRefreshCw}
                      aria-label={t("forgotPasswordModal.resendAria")}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <p className="text-slate-600 dark:text-slate-300 text-xs md:text-sm font-medium">
                  {t("forgotPasswordModal.step3Desc")}
                </p>
                <div className="space-y-3">
                  <PasswordField
                    label={t("forgotPasswordModal.newPasswordLabel")}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <PasswordField
                    label={t("forgotPasswordModal.confirmPasswordLabel")}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
            )}
          </Motion.div>
        </AnimatePresence>
      </div>

      {/* Custom Footer */}
      <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
        {step > 1 && (
          <Button
            variant="secondary"
            className="flex-1 py-3 text-xs uppercase font-bold"
            onClick={() => setStep(step - 1)}
            disabled={loading}
          >
            {t("forgotPasswordModal.backBtn")}
          </Button>
        )}
        <button
          type="button"
          disabled={loading}
          onClick={
            step === 1
              ? handleSendEmail
              : step === 2
                ? handleVerifyToken
                : handleResetPassword
          }
          className={`flex-[2] py-3.5 px-6 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98 ${
            step === 3
              ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
              : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          }`}
        >
          {loading ? (
            <>
              <UnifiedSpinner size="xs" variant="white" />
              <span>{t("forgotPasswordModal.processing")}</span>
            </>
          ) : step === 1 ? (
            t("forgotPasswordModal.sendOtpBtn")
          ) : step === 2 ? (
            t("forgotPasswordModal.verifyOtpBtn")
          ) : (
            t("forgotPasswordModal.resetPasswordBtn")
          )}
        </button>
      </div>
      {typeof onOpenAccountSupport === "function" && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={onOpenAccountSupport}
            className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
          >
            {t("login.cannotLoginLink")}
          </button>
        </div>
      )}
    </Modal>
  );
};

const PasswordField = ({ label, value, onChange }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider ml-1">
        {label}
      </label>
      <div className="relative group">
        <FiKey className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" />
        <input
          type={show ? "text" : "password"}
          className="w-full h-12 pl-11 pr-12 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition-all"
          value={value}
          onChange={onChange}
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
        >
          {show ? <FiEyeOff size={18} /> : <FiEye size={18} />}
        </button>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
