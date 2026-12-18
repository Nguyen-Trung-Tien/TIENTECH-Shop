import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { verifyEmailApi, resendVerificationApi } from "../../api/userApi";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";

import { CheckCircle, XCircle, Mail, ShieldAlert } from "lucide-react";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { AuthShell, Button } from "../../components/ui";
import AccountSupportModal from "../../components/AccountSupportModal/AccountSupportModal";

const VerifyEmail = () => {
  const { t } = useTranslation("auth");
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState("verifying"); // verifying, success, error
  const [message, setMessage] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const email = searchParams.get("email");
  const token = searchParams.get("token");

  useEffect(() => {
    const verify = async () => {
      if (!email || !token) {
        setStatus("error");
        setMessage(t("verifyEmail.missingParams"));
        return;
      }

      try {
        const res = await verifyEmailApi(email, token);
        if (res.errCode === 0) {
          setStatus("success");
          setMessage(res.errMessage || t("verifyEmail.verifySuccess"));
          showSuccessToast(t("verifyEmail.verifySuccess"));
        } else {
          setStatus("error");
          setMessage(res.errMessage || t("verifyEmail.verifyFailed"));
        }
      } catch (error) {
        setStatus("error");
        setMessage(
          error.response?.data?.errMessage ||
          error.response?.data?.message ||
          t("verifyEmail.verifyError"),
        );
      }
    };

    verify();
  }, [email, token, t]);

  const handleResend = async () => {
    if (!email) {
      showErrorToast(t("verifyEmail.missingEmailForResend"));
      return;
    }

    setIsResending(true);
    try {
      const res = await resendVerificationApi(email);
      if (res.errCode === 0) {
        showSuccessToast(t("verifyEmail.resendSuccess"));
      } else {
        showErrorToast(res.errMessage || t("verifyEmail.resendFailed"));
      }
    } catch (error) {
      showErrorToast(error, t("verifyEmail.resendError"));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell
      badge={t("verifyEmail.badge")}
      bannerTitle={t("verifyEmail.bannerTitle")}
      bannerHighlight="TIEN TECH"
      bannerSubtitle={t("verifyEmail.bannerSubtitle")}
      title={
        status === "verifying"
          ? t("verifyEmail.verifyingTitle")
          : status === "success"
          ? t("verifyEmail.successTitle")
          : t("verifyEmail.errorTitle")
      }
      backTo="/login"
      backLabel={t("verifyEmail.backToLogin")}
    >
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          {status === "verifying" && (
            <UnifiedSpinner size="xl" variant="primary" />
          )}
          {status === "success" && (
            <CheckCircle className="size-12 text-emerald-500" />
          )}
          {status === "error" && <XCircle className="size-12 text-rose-500" />}
        </div>

        <p className="text-sm text-surface-600 dark:text-dark-text-secondary break-words [overflow-wrap:anywhere]">
          {message}
        </p>

        <div className="space-y-3">
          {status === "success" && (
            <Link to="/login" className="block">
              <Button size="lg" className="w-full">
                {t("verifyEmail.loginNow")}
              </Button>
            </Link>
          )}

          {status === "error" && (
            <>
              <Button
                variant="outline"
                size="lg"
                onClick={handleResend}
                loading={isResending}
                className="w-full"
              >
                <Mail className="size-4" />
                {t("verifyEmail.resendButton")}
              </Button>
              <Button
                variant="primary"
                size="lg"
                onClick={() => setShowSupportModal(true)}
                className="w-full"
              >
                <ShieldAlert className="size-4" />
                {t("verifyEmail.requestAdminActivation")}
              </Button>
              <Link
                to="/register"
                className="block w-full text-primary dark:text-primary-light hover:underline text-sm font-medium text-center pt-1"
              >
                {t("verifyEmail.backToRegister")}
              </Link>
            </>
          )}

          {status === "verifying" && (
            <p className="text-xs text-surface-500 dark:text-dark-text-secondary">
              {t("verifyEmail.pleaseWait")}
            </p>
          )}
        </div>
      </div>
      <AccountSupportModal
        show={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        defaultEmail={email || ""}
        defaultType="kichhoattaikhoan"
      />
    </AuthShell>
  );
};

export default VerifyEmail;
