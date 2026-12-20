import React, { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import BrandLoader from "../components/Loading/BrandLoader";
import ForbiddenPage from "../pages/Forbidden/ForbiddenPage";
import { showErrorToast } from "../utils/toastHelper";
import { isStaffRole, hasPermission, hasAnyPermission } from "../utils/rbac";

const PrivateRoute = ({ requiredRole, requiredPermission }) => {
  const { user, isAuthenticated, isInitializing } = useSelector(
    (state) => state.user,
  );
  const location = useLocation();

  const roleAllowed = (() => {
    if (!requiredRole) return true;
    if (requiredRole === "admin") {
      return isStaffRole(user?.role);
    }
    const allowedRoles = Array.isArray(requiredRole)
      ? requiredRole
      : [requiredRole];
    return allowedRoles.includes(user?.role);
  })();

  const permissionAllowed = (() => {
    if (!requiredPermission) return true;
    if (Array.isArray(requiredPermission)) {
      return hasAnyPermission(user?.role, requiredPermission);
    }
    return hasPermission(user?.role, requiredPermission);
  })();

  const isForbidden =
    !isInitializing && isAuthenticated && (!roleAllowed || !permissionAllowed);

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
