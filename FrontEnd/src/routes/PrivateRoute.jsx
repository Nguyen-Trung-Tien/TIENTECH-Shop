import React, { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import BrandLoader from "../components/Loading/BrandLoader";
import ForbiddenPage from "../pages/Forbidden/ForbiddenPage";
import { showErrorToast } from "../utils/toastHelper";

const PrivateRoute = ({ requiredRole }) => {
  const { user, isAuthenticated, isInitializing } = useSelector(
    (state) => state.user,
  );
  const location = useLocation();

  const allowedRoles = Array.isArray(requiredRole)
    ? requiredRole
    : requiredRole === "admin"
      ? ["admin", "root"]
      : requiredRole
        ? [requiredRole]
        : null;

  const isForbidden =
    !isInitializing &&
    isAuthenticated &&
    allowedRoles &&
    !allowedRoles.includes(user?.role);

  useEffect(() => {
    if (isForbidden) {
      showErrorToast("Bạn không có quyền truy cập khu vực này (403).", {
        toastId: "forbidden_route_access",
      });
    }
  }, [isForbidden]);

  if (isInitializing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-dvh bg-slate-50 dark:bg-slate-950 p-4">
        <BrandLoader
          message="Đang xác thực phiên đăng nhập..."
          subMessage="Bảo mật tài khoản TIEN TECH"
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={requiredRole === "admin" ? "/admin/login" : "/login"}
        state={{ from: location }}
        replace
      />
    );
  }

  if (isForbidden) {
    return <ForbiddenPage />;
  }

  return <Outlet />;
};

export default PrivateRoute;
