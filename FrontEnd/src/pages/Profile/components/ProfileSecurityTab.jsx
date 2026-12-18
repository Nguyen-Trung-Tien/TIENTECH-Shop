import { useTranslation } from "react-i18next";
import React, { useState, useEffect, useCallback } from "react";
import { m as Motion } from "framer-motion";
import {
  Shield,
  Mail,
  Lock,
  CheckCircle2,
  Check,
  X,
  KeyRound,
  Smartphone,
  LogOut,
  Copy,
  RefreshCw,
} from "lucide-react";
import { Button, Input } from "../../../components/ui";
import {
  setup2faApi,
  enable2faApi,
  disable2faApi,
  getSessionsApi,
  revokeSessionApi,
  revokeOtherSessionsApi,
} from "../../../api/userApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const ProfileSecurityTab = ({
  receiveEmail,
  emailToggleLoading,
  onToggleEmailNotification,
  onOpenPasswordModal,
  twoFactorEnabled = false,
  onTwoFactorChanged,
}) => {
  const { t } = useTranslation("auth");
  const [setupData, setSetupData] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [showDisableForm, setShowDisableForm] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState(null);

  const fetchSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const res = await getSessionsApi();
      if (res?.errCode === 0 && Array.isArray(res.data)) {
        setSessions(res.data);
      }
    } catch {
      // Non-blocking
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleStart2FASetup = async () => {
    setTwoFactorLoading(true);
    try {
      const res = await setup2faApi();
      if (res?.errCode === 0 && res.data) {
        setSetupData(res.data);
        setOtpCode("");
        setBackupCodes([]);
      } else {
        showErrorToast(res?.errMessage || t("profilePage.sec2faSetupFail"));
      }
    } catch (err) {
      showErrorToast(err, t("profilePage.sec2faSetupErr"));
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleEnable2FA = async (e) => {
    e.preventDefault();
    if (!otpCode.trim()) return;
    setTwoFactorLoading(true);
    try {
      const res = await enable2faApi(otpCode.trim());
      if (res?.errCode === 0) {
        setBackupCodes(res.data?.backupCodes || []);
        setSetupData(null);
        setOtpCode("");
        showSuccessToast(res.errMessage || t("profilePage.sec2faEnableSuccess"));
        onTwoFactorChanged?.(true);
      } else {
        showErrorToast(res?.errMessage || t("profilePage.sec2faInvalidOtp"));
      }
    } catch (err) {
      showErrorToast(err, t("profilePage.sec2faEnableErr"));
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleDisable2FA = async (e) => {
    e.preventDefault();
    setTwoFactorLoading(true);
    try {
      const payload = { code: disableCode.trim() };
      if (disablePassword) {
        payload.password = disablePassword;
      }
      const res = await disable2faApi(payload);
      if (res?.errCode === 0) {
        setShowDisableForm(false);
        setDisablePassword("");
        setDisableCode("");
        setBackupCodes([]);
        showSuccessToast(res.errMessage || t("profilePage.sec2faDisableSuccess"));
        onTwoFactorChanged?.(false);
      } else {
        showErrorToast(res?.errMessage || t("profilePage.sec2faDisableFail"));
      }
    } catch (err) {
      showErrorToast(err, t("profilePage.sec2faDisableErr"));
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    setRevokingId(sessionId);
    try {
      const res = await revokeSessionApi(sessionId);
      if (res?.errCode === 0) {
        showSuccessToast(t("profilePage.secSessionsRevokedOne"));
        fetchSessions();
      } else {
        showErrorToast(res?.errMessage || t("profilePage.secSessionsRevokeFail"));
      }
    } catch (err) {
      showErrorToast(err, t("profilePage.secSessionsRevokeErr"));
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeOthers = async () => {
    setRevokingId("others");
    try {
      const res = await revokeOtherSessionsApi();
      if (res?.errCode === 0) {
        showSuccessToast(res.errMessage || t("profilePage.secSessionsRevokedOthers"));
        fetchSessions();
      } else {
        showErrorToast(res?.errMessage || t("profilePage.secSessionsRevokeOthersFail"));
      }
    } catch (err) {
      showErrorToast(err, t("profilePage.secSessionsRevokeOthersErr"));
    } finally {
      setRevokingId(null);
    }
  };

  const handleCopyText = (text, label) => {
    navigator.clipboard?.writeText(text);
    showSuccessToast(t("profilePage.secCopiedLabel", { label }));
  };

  return (
    <Motion.div
      key="security"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.2 }}
      className="bg-white dark:bg-dark-surface rounded-2xl p-5 sm:p-6 md:p-8 border border-slate-200/80 dark:border-dark-border shadow-soft space-y-6"
    >
      <div className="flex items-center justify-between pb-6 border-b border-slate-100 dark:border-dark-border">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">
            {t("profilePage.secTitle")}
          </h3>
          <p className="text-xs text-slate-400 dark:text-dark-text-secondary font-medium mt-0.5 break-words [overflow-wrap:anywhere]">
            {t("profilePage.secSubtitle")}
          </p>
        </div>
        <div className="size-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
          <Shield className="size-5" />
        </div>
      </div>

      {/* Email Notifications Toggle */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-cyan-50/50 dark:from-dark-bg dark:via-dark-bg dark:to-dark-bg border border-blue-100 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          <div
            className={`size-12 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
              receiveEmail
                ? "bg-primary text-white shadow-lg shadow-primary/30"
                : "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
            }`}
          >
            <Mail className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                {t("profilePage.emailNotifTitle")}
              </h4>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-colors ${
                  receiveEmail
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                }`}
              >
                {receiveEmail ? t("profilePage.secEmailOnBadge") : t("profilePage.secEmailOffBadge")}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-dark-text-secondary font-medium mt-1 max-w-xl leading-relaxed break-words [overflow-wrap:anywhere]">
              {t("profilePage.secEmailLongDesc")}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleEmailNotification}
          disabled={emailToggleLoading}
          className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full p-1 transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/40 self-start sm:self-center ${
            receiveEmail
              ? "bg-primary shadow-md shadow-primary/25"
              : "bg-slate-300 dark:bg-slate-700"
          } ${emailToggleLoading ? "opacity-60 cursor-wait" : ""}`}
          aria-label={t("profilePage.emailToggleAria")}
        >
          <Motion.span
            animate={{ x: receiveEmail ? 24 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="pointer-events-none flex size-6 items-center justify-center rounded-full bg-white shadow-md"
          >
            {emailToggleLoading ? (
              <div className="size-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : receiveEmail ? (
              <Check className="size-3.5 text-primary stroke-[3]" />
            ) : (
              <X className="size-3 text-slate-400 stroke-[2.5]" />
            )}
          </Motion.span>
        </button>
      </div>

      {/* Password & 2FA Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-dark-bg border border-slate-200/60 dark:border-dark-border flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="size-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Lock className="size-4" />
              </div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                {t("profilePage.secPwdTitle")}
              </h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-dark-text-secondary font-medium">
              {t("profilePage.secPwdDesc")}
            </p>
          </div>
          <Button
            variant="primary"
            size="md"
            className="w-full justify-center min-h-[44px]"
            icon={Lock}
            onClick={onOpenPasswordModal}
          >
            {t("profilePage.secPwdBtn")}
          </Button>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-dark-bg border border-slate-200/60 dark:border-dark-border flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <KeyRound className="size-4" />
                </div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                  {t("profilePage.sec2faTitle")}
                </h4>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  twoFactorEnabled
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                    : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                }`}
              >
                {twoFactorEnabled ? t("profilePage.sec2faEnabled") : t("profilePage.sec2faDisabled")}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-dark-text-secondary font-medium">
              {t("profilePage.sec2faDesc")}
            </p>
          </div>

          {!twoFactorEnabled ? (
            <Button
              variant="secondary"
              size="md"
              className="w-full justify-center min-h-[44px]"
              icon={KeyRound}
              loading={twoFactorLoading}
              onClick={handleStart2FASetup}
            >
              {t("profilePage.sec2faSetupBtn")}
            </Button>
          ) : (
            <Button
              variant="danger"
              size="md"
              className="w-full justify-center min-h-[44px]"
              onClick={() => setShowDisableForm((v) => !v)}
            >
              {showDisableForm ? t("profilePage.sec2faCancelDisableBtn") : t("profilePage.sec2faDisableBtn")}
            </Button>
          )}
        </div>
      </div>

      {/* 2FA QR Setup Panel */}
      {setupData && (
        <div className="p-5 rounded-2xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
          <h4 className="text-sm font-black text-slate-900 dark:text-white">
            {t("profilePage.sec2faStep1")}
          </h4>
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <img
              src={setupData.qrCodeDataUrl}
              alt="QR Code 2FA"
              className="size-40 rounded-xl bg-white p-2 border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-3 w-full">
              <div className="text-xs text-slate-600 dark:text-dark-text-secondary">
                {t("profilePage.sec2faManualKey")}
                <div className="mt-1 flex items-center gap-2">
                  <code className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border font-mono text-xs break-all">
                    {setupData.secret}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyText(setupData.secret, t("profilePage.secSecretLabel"))}
                    className="p-2 rounded-lg bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border hover:bg-slate-100"
                    aria-label={t("profilePage.sec2faCopySecretAria")}
                  >
                    <Copy className="size-3.5" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleEnable2FA} className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder={t("profilePage.sec2faOtpPlaceholder")}
                  maxLength={6}
                  className="flex-1"
                />
                <Button type="submit" variant="primary" loading={twoFactorLoading}>
                  {t("profilePage.sec2faConfirmEnable")}
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Backup Codes Display (shown once after enabling) */}
      {backupCodes.length > 0 && (
        <div className="p-5 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/20 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-black text-amber-900 dark:text-amber-300">
              {t("profilePage.sec2faBackupTitle")}
            </h4>
            <Button
              size="sm"
              variant="secondary"
              icon={Copy}
              onClick={() => handleCopyText(backupCodes.join("\n"), t("profilePage.secBackupLabel"))}
            >
              {t("profilePage.sec2faCopyAll")}
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {backupCodes.map((c) => (
              <code
                key={c}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-dark-surface border border-amber-200 dark:border-amber-800 text-center font-mono text-xs font-bold"
              >
                {c}
              </code>
            ))}
          </div>
        </div>
      )}

      {/* Disable 2FA Form */}
      {showDisableForm && twoFactorEnabled && (
        <form
          onSubmit={handleDisable2FA}
          className="p-5 rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 space-y-3"
        >
          <h4 className="text-sm font-black text-rose-800 dark:text-rose-300">
            {t("profilePage.sec2faDisableTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              type="password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder={t("profilePage.sec2faCurrPwdPlaceholder")}
            />
            <Input
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value)}
              placeholder={t("profilePage.sec2faDisableCodePlaceholder")}
            />
          </div>
          <Button type="submit" variant="danger" loading={twoFactorLoading}>
            {t("profilePage.sec2faConfirmDisable")}
          </Button>
        </form>
      )}

      {/* Active Sessions Management */}
      <div className="pt-4 border-t border-slate-100 dark:border-dark-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="size-4 text-primary" />
              {t("profilePage.secSessionsTitle", { count: sessions.length })}
            </h4>
            <p className="text-xs text-slate-400 dark:text-dark-text-secondary">
              {t("profilePage.secSessionsSub")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              loading={sessionsLoading}
              onClick={fetchSessions}
            >
              {t("profilePage.secSessionsRefresh")}
            </Button>
            {sessions.length > 1 && (
              <Button
                size="sm"
                variant="danger"
                icon={LogOut}
                loading={revokingId === "others"}
                onClick={handleRevokeOthers}
              >
                {t("profilePage.secSessionsRevokeOthers")}
              </Button>
            )}
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-bg text-xs text-slate-500 text-center">
            Chưa có dữ liệu phiên thiết bị được ghi nhận.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-200/70 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white break-words">
                      {s.deviceName || "Thiết bị không xác định"}
                    </span>
                    {s.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                        Phiên hiện tại
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-dark-text-secondary mt-0.5 break-words">
                    IP: {s.ipAddress || "Ẩn"} • Hoạt động:{" "}
                    {s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleString("vi-VN") : "Vừa xong"}
                  </p>
                </div>
                {!s.isCurrent && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={LogOut}
                    loading={revokingId === s.id}
                    onClick={() => handleRevokeSession(s.id)}
                  >
                    Đăng xuất
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
        <CheckCircle2 className="size-4" /> Tài khoản được bảo vệ bởi cơ chế chống CSRF &amp; Token Rotation
      </div>
    </Motion.div>
  );
};

export default ProfileSecurityTab;
