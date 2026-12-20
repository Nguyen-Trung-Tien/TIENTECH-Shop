import React, { Suspense, lazy } from "react";
import { useTranslation } from "react-i18next";
import { Routes, Route, Navigate } from "react-router-dom";
import PrivateRoute from "./PrivateRoute";
import PublicRouteAdmin from "./PublicRouteAdmin";
import AdminLayout from "../Admin/AdminLayout";
import BrandLoader from "../components/Loading/BrandLoader";

const AdminLogin = lazy(() => import("../Admin/pages/LoginAdmin/AdminLogin"));
const Dashboard = lazy(() => import("../Admin/pages/Dashboard/Dashboard"));
const AdminSearch = lazy(() => import("../Admin/pages/Dashboard/AdminSearch"));
const Categories = lazy(() => import("../Admin/pages/Categories/Categories"));
const OrderManage = lazy(() => import("../Admin/pages/OrderManage/OrderManage"));
const ProductManage = lazy(() => import("../Admin/pages/ProductManage/ProductManage"));
const UserManage = lazy(() => import("../Admin/pages/UserManage/UserManage"));
const Revenue = lazy(() => import("../Admin/pages/Revenue/Revenue"));
const ReviewPage = lazy(() => import("../Admin/pages/ReviewPage/ReviewPage"));
const PaymentPage = lazy(() => import("../Admin/pages/Payment/PaymentPage"));
const BrandManage = lazy(() => import("../Admin/pages/BrandManage/BrandManage"));
const VoucherManage = lazy(() => import("../Admin/pages/VoucherManage/VoucherManage"));
const ContactManage = lazy(() => import("../Admin/pages/ContactManage/ContactManage"));
const LiveChatConsole = lazy(() => import("../Admin/pages/LiveChat/LiveChatConsole"));
const SystemSettingsPage = lazy(() => import("../Admin/pages/SystemSettings/SystemSettingsPage"));
const TradeInManage = lazy(() => import("../Admin/pages/TradeInManage/TradeInManage"));
const WarrantyManage = lazy(() => import("../Admin/pages/WarrantyManage/WarrantyManage"));
const InventoryManage = lazy(() => import("../Admin/pages/InventoryManage/InventoryManage"));
const AuditLogManage = lazy(() => import("../Admin/pages/AuditLogManage/AuditLogManage"));
const AbandonedCartsPage = lazy(() => import("../Admin/pages/AbandonedCarts/AbandonedCartsPage"));
const AttributeManage = lazy(() => import("../Admin/pages/AttributeManage/AttributeManage"));
const ArticleManage = lazy(() => import("../Admin/pages/ArticleManage/ArticleManage"));
const LoyaltyManage = lazy(() => import("../Admin/pages/LoyaltyManage/LoyaltyManage"));
const InvoiceManage = lazy(() => import("../Admin/pages/InvoiceManage/InvoiceManage"));
const NotFound = lazy(() => import("../pages/NotFound/NotFound"));
const ServerErrorPage = lazy(() => import("../pages/ServerError/ServerErrorPage"));

const AdminLoadingFallback = () => {
  const { t } = useTranslation("common");
  return (
    <BrandLoader
      minHeight="min-h-dvh"
      message={t("routeLoading.adminMessage")}
      subMessage={t("routeLoading.adminSubMessage")}
    />
  );
};

const AdminRoutes = () => {
  return (
    <Suspense fallback={<AdminLoadingFallback />}>
      <Routes>
        <Route element={<PublicRouteAdmin />}>
          <Route path="login" element={<AdminLogin />} />
        </Route>

        <Route element={<PrivateRoute requiredRole="admin" />}>
          <Route element={<AdminLayout />}>
            <Route element={<PrivateRoute requiredPermission="dashboard:view" />}>
              <Route index element={<Dashboard />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="search" element={<AdminSearch />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="revenue:view" />}>
              <Route path="revenue" element={<Revenue />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="orders:read" />}>
              <Route path="orders" element={<OrderManage />} />
              <Route path="order/:id" element={<OrderManage />} />
              <Route path="orders-return" element={<Navigate to="/admin/orders?tab=return_requested" replace />} />
              <Route path="orders-cancel" element={<Navigate to="/admin/orders?tab=cancel_requested" replace />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="products:read" />}>
              <Route path="products" element={<ProductManage />} />
              <Route path="product/edit/:id" element={<ProductManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="users:read" />}>
              <Route path="users" element={<UserManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="categories:manage" />}>
              <Route path="categories" element={<Categories />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="payments:read" />}>
              <Route path="payment" element={<PaymentPage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="reviews:read" />}>
              <Route path="reviews" element={<ReviewPage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="brands:manage" />}>
              <Route path="brands" element={<BrandManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="vouchers:read" />}>
              <Route path="vouchers" element={<VoucherManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="tickets:manage" />}>
              <Route path="contacts" element={<ContactManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="live_chat:manage" />}>
              <Route path="live-chat" element={<LiveChatConsole />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="trade_in:read" />}>
              <Route path="trade-in" element={<TradeInManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="warranty:read" />}>
              <Route path="warranties" element={<WarrantyManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="inventory:read" />}>
              <Route path="inventory" element={<InventoryManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="audit_logs:view" />}>
              <Route path="audit-logs" element={<AuditLogManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="abandoned_carts:manage" />}>
              <Route path="abandoned-carts" element={<AbandonedCartsPage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="attributes:manage" />}>
              <Route path="attributes" element={<AttributeManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="articles:manage" />}>
              <Route path="articles" element={<ArticleManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="loyalty:manage" />}>
              <Route path="loyalty" element={<LoyaltyManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="invoices:read" />}>
              <Route path="invoices" element={<InvoiceManage />} />
            </Route>
            <Route element={<PrivateRoute requiredPermission="settings:manage" />}>
              <Route path="settings" element={<SystemSettingsPage />} />
            </Route>
            <Route path="500" element={<ServerErrorPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
        <Route path="500" element={<ServerErrorPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

export default AdminRoutes;
