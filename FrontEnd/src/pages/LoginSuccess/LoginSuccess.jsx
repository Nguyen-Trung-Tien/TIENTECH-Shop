import React, { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { getMeApi } from "../../api/userApi";
import { setUser } from "../../redux/userSlice";
import { isStaffRole } from "../../utils/rbac";
import BrandLoader from "../../components/Loading/BrandLoader";

const LoginSuccess = () => {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const target = searchParams.get("target");

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const res = await getMeApi();
        if (res.errCode === 0 && res.data) {
          const user = res.data;
          const minimalUser = {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            phone: user.phone,
            address: user.address,
            avatar: user.avatar,
            points: user.points,
            rank: user.rank,
            twoFactorEnabled: Boolean(user.twoFactorEnabled),
          };
          dispatch(setUser({ user: minimalUser }));

          if (target === "admin" || isStaffRole(user.role)) {
            if (!isStaffRole(user.role)) {
              showErrorToast(t("loginSuccess.noAdminAccess"));
              navigate("/admin/login");
              return;
            }
            showSuccessToast(t("loginSuccess.adminLoginSuccess"));
            navigate("/admin/dashboard");
            return;
          }

          let postLoginRedirect = "/";
          try {
            const stored = sessionStorage.getItem(
              "tientech_post_login_redirect",
            );
            sessionStorage.removeItem("tientech_post_login_redirect");
            if (
              stored &&
              stored.startsWith("/") &&
              !stored.startsWith("//") &&
              !stored.startsWith("/admin")
            ) {
              postLoginRedirect = stored;
            }
          } catch {
            // Ignore storage errors
          }

          showSuccessToast(t("loginSuccess.googleLoginSuccess"));
          navigate(postLoginRedirect, { replace: true });
        } else {
          showErrorToast(res?.errMessage || t("loginSuccess.fetchUserFailed"));
          navigate(target === "admin" ? "/admin/login" : "/login");
        }
      } catch (error) {
        showErrorToast(error, t("loginSuccess.loginError"));
        navigate(target === "admin" ? "/admin/login" : "/login");
      }
    };

    fetchUserData();
  }, [dispatch, navigate, target, t]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-surface-50 dark:bg-dark-bg">
      <BrandLoader fullScreen size="lg"  />
      <div className="text-center mt-4">
        <p className="text-lg font-medium text-surface-600 dark:text-dark-text-secondary">{t("loginSuccess.completing")}</p>
      </div>
    </div>
  );
};

export default LoginSuccess;
