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
            <Route index element={<Dashboard />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="search" element={<AdminSearch />} />
            <Route path="orders" element={<OrderManage />} />
            <Route path="order/:id" element={<OrderManage />} />
            <Route path="orders-return" element={<Navigate to="/admin/orders?tab=return_requested" replace />} />
            <Route path="orders-cancel" element={<Navigate to="/admin/orders?tab=cancel_requested" replace />} />
            <Route path="products" element={<ProductManage />} />
            <Route path="product/edit/:id" element={<ProductManage />} />
            <Route path="users" element={<UserManage />} />
            <Route path="revenue" element={<Revenue />} />
            <Route path="categories" element={<Categories />} />
            <Route path="payment" element={<PaymentPage />} />
            <Route path="reviews" element={<ReviewPage />} />
            <Route path="brands" element={<BrandManage />} />
            <Route path="vouchers" element={<VoucherManage />} />
            <Route path="contacts" element={<ContactManage />} />
            <Route path="live-chat" element={<LiveChatConsole />} />
            <Route path="trade-in" element={<TradeInManage />} />
            <Route path="warranties" element={<WarrantyManage />} />
            <Route path="inventory" element={<InventoryManage />} />
            <Route path="audit-logs" element={<AuditLogManage />} />
            <Route path="abandoned-carts" element={<AbandonedCartsPage />} />
            <Route path="attributes" element={<AttributeManage />} />
            <Route path="articles" element={<ArticleManage />} />
            <Route path="loyalty" element={<LoyaltyManage />} />
            <Route path="invoices" element={<InvoiceManage />} />
            <Route path="settings" element={<SystemSettingsPage />} />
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
