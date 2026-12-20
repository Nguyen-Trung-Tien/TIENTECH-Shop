import React from "react";
import { Outlet, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { isStaffRole } from "../utils/rbac";

const PublicRouteAdmin = () => {
  const { user, isAuthenticated, isInitializing } = useSelector((state) => state.user);

  if (!isInitializing && isAuthenticated && isStaffRole(user?.role)) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
};

export default PublicRouteAdmin;
