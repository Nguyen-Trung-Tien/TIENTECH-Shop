import { Routes, Route, Navigate } from "react-router-dom";
import PublicRoute from "./PublicRoute";
import PrivateRoute from "./PrivateRoute";

import LayoutComponent from "../components/LayoutComponent/LayoutComponent";

import React, { Suspense, lazy } from "react";
import { useTranslation } from "react-i18next";
import BrandLoader from "../components/Loading/BrandLoader";
import LoginPage from "../pages/LoginPage/LoginPage";
import RegisterPage from "../pages/RegisterPage/RegisterPage";

const HomePage = lazy(() => import("../pages/HomePage/HomePage"));
const LoginSuccess = lazy(() => import("../pages/LoginSuccess/LoginSuccess"));
const VerifyEmail = lazy(() => import("../pages/VerifyEmail/VerifyEmail"));
const ResetPasswordPage = lazy(() => import("../pages/ResetPasswordPage/ResetPasswordPage"));
const OTPVerification = lazy(() => import("../pages/OTPVerification/OTPVerification"));
const CartPage = lazy(() => import("../pages/CartPage/CartPage"));
const CheckoutPage = lazy(() => import("../pages/CheckoutPage/CheckoutPage"));
const CheckoutSuccess = lazy(() => import("../pages/CheckoutSuccess/CheckoutSuccess"));
const CheckoutFailed = lazy(() => import("../pages/CheckoutFailed/CheckoutFailed"));
const ProductCompareHub = lazy(() => import("../features/compare/ComparePage"));
const Profile = lazy(() => import("../pages/Profile/Profile"));
const Notifications = lazy(() => import("../pages/Notifications/Notifications"));
const NotFound = lazy(() => import("../pages/NotFound/NotFound"));
const ServerErrorPage = lazy(() => import("../pages/ServerError/ServerErrorPage"));
const ProductDetailPage = lazy(() => import("../pages/ProductDetailPage/ProductDetailPage"));
const ProductListPage = lazy(() => import("../pages/ProductListPage/ProductListPage"));
const BrandPage = lazy(() => import("../pages/BrandPage/BrandPage"));
const FortuneProducts = lazy(() => import("../components/FortuneProducts/FortuneProducts"));
const OrderPage = lazy(() => import("../pages/OrderPage/OrderPage"));
const OrderDetail = lazy(() => import("../pages/OrderDetail/OrderDetail"));
const OrderTrackingPage = lazy(() => import("../pages/OrderTrackingPage/OrderTrackingPage"));
const AboutPage = lazy(() => import("../pages/AboutPage/AboutPage"));
const WishlistPage = lazy(() => import("../pages/WishlistPage/WishlistPage"));
const ContactPage = lazy(() => import("../pages/ContactPage/ContactPage"));
const SupportTicketsPage = lazy(() => import("../pages/SupportTickets/SupportTicketsPage"));
const SupportHub = lazy(() => import("../pages/SupportPage/SupportHub"));
const FAQPage = lazy(() => import("../pages/SupportPage/FAQPage"));
const WarrantyLookupPage = lazy(() => import("../features/warranty/WarrantyLookupPage"));
const TradeInPage = lazy(() => import("../features/trade-in/TradeInPage"));
const CustomerHubPage = lazy(() => import("../features/account/CustomerHubPage"));
const MyInvoicesPage = lazy(() => import("../features/invoices/MyInvoicesPage"));
const FlashSalePage = lazy(() => import("../features/flash-sale/FlashSalePage"));
const LoyaltyPage = lazy(() => import("../features/loyalty/LoyaltyPage"));
const PCBuilderPage = lazy(() => import("../features/pc-builder/PCBuilderPage"));
const TechHubPage = lazy(() => import("../features/tech-hub/TechHubPage"));
const ArticleDetailPage = lazy(() => import("../features/tech-hub/ArticleDetailPage"));
const WarrantyPage = lazy(() => import("../pages/SupportPage/WarrantyPage"));
const ShippingPage = lazy(() => import("../pages/SupportPage/ShippingPage"));
const PaymentPage = lazy(() => import("../pages/SupportPage/PaymentPage"));

const UserLoadingFallback = () => {
  const { t } = useTranslation("common");
  return (
    <BrandLoader
      minHeight="min-h-[70vh]"
      message={t("routeLoading.userMessage")}
      subMessage={t("routeLoading.userSubMessage")}
    />
  );
};

const OrderResultFallback = () => {
  const { t } = useTranslation("common");
  return <BrandLoader minHeight="min-h-[60vh]" message={t("routeLoading.orderResultMessage")} />;
};

const RouteFallback = ({ messageKey, fallbackMessage, subMessageKey, fallbackSubMessage }) => {
  const { t } = useTranslation("common");
  return (
    <BrandLoader
      minHeight="min-h-[60vh]"
      message={t(messageKey, fallbackMessage)}
      subMessage={subMessageKey ? t(subMessageKey, fallbackSubMessage) : undefined}
    />
  );
};


const UserRoutes = () => {
  return (
    <Suspense fallback={<UserLoadingFallback />}>
    <Routes>
      <Route element={<PublicRoute />}>
        <Route
          path="login"
          element={
            <LayoutComponent isShowHeader={false} isShowFooter={false}>
              <LoginPage />
            </LayoutComponent>
          }
        />
        <Route
          path="register"
          element={
            <LayoutComponent isShowHeader={false} isShowFooter={false}>
              <RegisterPage />
            </LayoutComponent>
          }
        />
        <Route
          path="verify-email"
          element={<VerifyEmail />}
        />
        <Route
          path="reset-password"
          element={
            <LayoutComponent isShowHeader={false} isShowFooter={false}>
              <ResetPasswordPage />
            </LayoutComponent>
          }
        />
        <Route
          path="verify-account"
          element={<OTPVerification />}
        />
      </Route>

      <Route path="login-success" element={<LoginSuccess />} />

      <Route
        path="cart"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <CartPage />
          </LayoutComponent>
        }
      />
      <Route
        path="fortune-products"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <FortuneProducts />
          </LayoutComponent>
        }
      />

      <Route element={<PrivateRoute />}>
        <Route
          path="checkout"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <CheckoutPage />
            </LayoutComponent>
          }
        />
        <Route
          path="checkout-success/:orderId?"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Suspense fallback={<OrderResultFallback />}>
                <CheckoutSuccess />
              </Suspense>
            </LayoutComponent>
          }
        />
        <Route
          path="checkout-failed/:orderId?"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Suspense fallback={<RouteFallback messageKey="routeLoading.orderResultMessage" fallbackMessage="Đang tải thông tin đơn hàng..." />}>
                <CheckoutFailed />
              </Suspense>
            </LayoutComponent>
          }
        />
        <Route
          path="order-history"
          element={<Navigate to="/orders" replace />}
        />
        <Route
          path="support-tickets"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Suspense fallback={<RouteFallback messageKey="routeLoading.ticketsMessage" fallbackMessage="Đang tải danh sách hỗ trợ..." />}>
                <SupportTicketsPage />
              </Suspense>
            </LayoutComponent>
          }
        />
        <Route
          path="orders"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <OrderPage />
            </LayoutComponent>
          }
        />
        <Route
          path="orders-detail/:id"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <OrderDetail />
            </LayoutComponent>
          }
        />
        <Route
          path="track-order"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Suspense fallback={<RouteFallback messageKey="routeLoading.trackingMessage" fallbackMessage="Đang tải trang tra cứu..." />}>
                <OrderTrackingPage />
              </Suspense>
            </LayoutComponent>
          }
        />
        <Route
          path="profile"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Profile />
            </LayoutComponent>
          }
        />
        <Route
          path="my-hub"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <CustomerHubPage />
            </LayoutComponent>
          }
        />
        <Route
          path="my-invoices"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <MyInvoicesPage />
            </LayoutComponent>
          }
        />
        <Route
          path="notifications"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <Notifications />
            </LayoutComponent>
          }
        />
        <Route
          path="wishlist"
          element={
            <LayoutComponent isShowHeader={true} isShowFooter={true}>
              <WishlistPage />
            </LayoutComponent>
          }
        />
      </Route>

      <Route
        index
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <HomePage />
          </LayoutComponent>
        }
      />
      <Route
        path="product-detail/:slug"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ProductDetailPage />
          </LayoutComponent>
        }
      />
      <Route
        path="product-list"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ProductListPage />
          </LayoutComponent>
        }
      />
      <Route
        path="category/:slug"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ProductListPage />
          </LayoutComponent>
        }
      />
      <Route
        path="brand"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <BrandPage />
          </LayoutComponent>
        }
      />
      <Route
        path="brand/:slug"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ProductListPage />
          </LayoutComponent>
        }
      />
      <Route
        path="products"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ProductListPage />
          </LayoutComponent>
        }
      />
      <Route
        path="flash-sale"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <FlashSalePage />
          </LayoutComponent>
        }
      />
      <Route
        path="loyalty"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <LoyaltyPage />
          </LayoutComponent>
        }
      />
      <Route
        path="pc-builder"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <PCBuilderPage />
          </LayoutComponent>
        }
      />
      <Route
        path="tech-hub"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <TechHubPage />
          </LayoutComponent>
        }
      />
      <Route
        path="tech-hub/:slug"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ArticleDetailPage />
          </LayoutComponent>
        }
      />
      <Route
        path="compare"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <Suspense fallback={<RouteFallback messageKey="routeLoading.compareMessage" fallbackMessage="Đang tải ma trận so sánh..." subMessageKey="routeLoading.compareSubMessage" fallbackSubMessage="Phân tích & đối chiếu thông số thông minh" />}>
              <ProductCompareHub />
            </Suspense>
          </LayoutComponent>
        }
      />
      <Route
        path="about"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <AboutPage />
          </LayoutComponent>
        }
      />
      <Route
        path="contact"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ContactPage />
          </LayoutComponent>
        }
      />
      <Route
        path="support"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <SupportHub />
          </LayoutComponent>
        }
      />
      <Route
        path="support/faq"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <FAQPage />
          </LayoutComponent>
        }
      />
      <Route
        path="support/warranty"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <WarrantyPage />
          </LayoutComponent>
        }
      />
      <Route
        path="support/shipping-returns"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ShippingPage />
          </LayoutComponent>
        }
      />
      <Route
        path="support/payment"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <PaymentPage />
          </LayoutComponent>
        }
      />
      <Route
        path="warranty-lookup"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <WarrantyLookupPage />
          </LayoutComponent>
        }
      />
      <Route
        path="trade-in"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <TradeInPage />
          </LayoutComponent>
        }
      />

      <Route
        path="500"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <ServerErrorPage />
          </LayoutComponent>
        }
      />

      <Route
        path="*"
        element={
          <LayoutComponent isShowHeader={true} isShowFooter={true}>
            <NotFound />
          </LayoutComponent>
        }
      />
    </Routes>
    </Suspense>
  );
};

export default UserRoutes;
