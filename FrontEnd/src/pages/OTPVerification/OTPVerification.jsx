import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { verifyEmailApi, resendVerificationApi } from "../../api/userApi";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../utils/toastHelper";
import { Mail } from "lucide-react";
import { AuthShell, Button, OtpInput } from "../../components/ui";

const OTPVerification = () => {
  const { t } = useTranslation("auth");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const email = searchParams.get("email");

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timer, setTimer] = useState(60);

  useEffect(() => {
    if (!email) {
      showErrorToast(t("otp.missingEmail"));
      navigate("/register");
    }
  }, [email, navigate, t]);

  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpCode = otp.trim();
    if (otpCode.length !== 6) {
      showWarningToast(t("otp.enterSixDigits"));
      return;
    }

    setLoading(true);
    try {
      const res = await verifyEmailApi(email, otpCode);
      if (res.errCode === 0) {
        showSuccessToast(t("otp.verifySuccess"));
        navigate("/login");
      } else {
        showErrorToast(res.errMessage || t("otp.invalidCode"));
      }
    } catch (error) {
      showErrorToast(error, t("otp.verifyFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setResending(true);
    try {
      const res = await resendVerificationApi(email);
      if (res.errCode === 0) {
        showSuccessToast(t("otp.resendSuccess"));
        setTimer(60);
        setOtp("");
      } else {
        showErrorToast(res.errMessage || t("otp.resendFailed"));
      }
    } catch (error) {
      showErrorToast(error, t("otp.resendError"));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      badge={t("otp.badge")}
      bannerTitle={t("otp.bannerTitle")}
      bannerHighlight="TIEN TECH"
      bannerSubtitle={t("otp.bannerSubtitle")}
      title={t("otp.title")}
      subtitle={t("otp.subtitle", { email: email || "" })}
      backTo="/register"
      backLabel={t("otp.backToRegister")}
    >
      <div className="space-y-6">
        <div className="size-14 bg-primary/10 dark:bg-primary/20 rounded-2xl flex items-center justify-center mx-auto">
          <Mail className="size-7 text-primary" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <OtpInput
            length={6}
            value={otp}
            onChange={setOtp}
            disabled={loading}
          />

          <Button type="submit" size="md" loading={loading} className="w-full h-10">
            {t("otp.confirmButton")}
          </Button>
        </form>

        <div className="text-center space-y-3">
          <p className="text-surface-500 dark:text-dark-text-secondary text-sm">
            {t("otp.didNotReceive")}{" "}
            {timer > 0 ? (
              <span className="text-primary font-bold">
                {t("otp.resendCountdown", { seconds: timer })}
              </span>
            ) : (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={handleResend}
                loading={resending}
                className="p-0 h-auto font-bold"
              >
                {t("otp.resendNow")}
              </Button>
            )}
          </p>
        </div>
      </div>
    </AuthShell>
  );
};

export default OTPVerification;
