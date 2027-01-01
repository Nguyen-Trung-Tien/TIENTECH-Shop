import { createOrder } from "../../api/orderApi";
import { calculateShippingFeeApi } from "../../api/shippingApi";
import { requestInvoiceApi } from "../../api/invoiceApi";
import {
  CheckCircle2 as FiCheckCircle,
  ShoppingBag as FiShoppingBag,
  Award as FiAward,
  Truck,
  ReceiptText,
  ArrowRight,
  Check,
  Loader2,
} from "lucide-react";
import { useEffect, useLayoutEffect, useState, useRef, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";
import {
  createVnpayPaymentApi,
  createPaypalOrderApi,
  capturePaypalOrderApi,
} from "../../api/paymentApi";
import { getMeApi } from "../../api/userApi";
import { removePurchasedItems, applyVoucher, removeVoucher } from "../../redux/cartSlice";
import {
  clearCheckoutSession,
  setCheckoutPointsUsed,
} from "../../redux/checkoutSlice";
import { setUser } from "../../redux/userSlice";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { waitForGuestCartSync } from "../../utils/guestCart";
import {
  calculateMaxUsablePoints,
  getTierProgress,
  POINT_VALUE_VND,
} from "../../utils/loyaltyHelper";
import CheckoutForm from "./CheckoutForm";
import OrderSummary from "./OrderSummary";
import VoucherSelector from "../../components/Cart/VoucherSelector";
import { AlertBanner, PageShell } from "../../components/ui";
import { useUnsavedChangesGuard } from "../../hooks/useUnsavedChangesGuard";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";
import { useSystemSettings } from "../../context/useSystemSettings";
import { createCheckoutSchema } from "../../features/checkout/schemas";

const generateUuid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `checkout_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const CheckoutPage = () => {
  const { t, i18n } = useTranslation(["checkout", "errors", "common", "orders"]);
  useDocumentMeta({
    title: t("checkout:title"),
    description: t("checkout:subtitle"),
    canonicalPath: "/checkout",
  });

  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.user.user);
  const appliedVoucher = useSelector((state) => state.cart.appliedVoucher);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const checkoutState = useSelector((state) => state.checkout);
  const { freeshipMinOrder, defaultShippingFee } = useSystemSettings();

  const selectedItems = useMemo(() => {
    if (
      Array.isArray(location.state?.selectedItems) &&
      location.state.selectedItems.length > 0
    ) {
      return location.state.selectedItems;
    }
    return Array.isArray(checkoutState?.items) ? checkoutState.items : [];
  }, [location.state?.selectedItems, checkoutState?.items]);

  const checkoutMode = location.state?.mode || checkoutState?.mode || "cart";

  const [checkoutBannerError, setCheckoutBannerError] = useState(null);
  const [shippingProvider, setShippingProvider] = useState("ghn");
  const [needVatInvoice, setNeedVatInvoice] = useState(false);
  const [vatForm, setVatForm] = useState({
    companyName: "",
    taxCode: "",
    companyAddress: "",
    invoiceEmail: "",
  });
  const [vatErrors, setVatErrors] = useState({});

  const validateVatForm = (form = vatForm) => {
    const nextErrors = {};
    const companyName = form.companyName.trim();
    const taxCode = form.taxCode.trim();
    const companyAddress = form.companyAddress.trim();
    const invoiceEmail = form.invoiceEmail.trim();

    if (!companyName || companyName.length < 2) {
      nextErrors.companyName = t("orders:vatInvoices.modal.errorRequired");
    }
    if (!taxCode) {
      nextErrors.taxCode = t("orders:vatInvoices.modal.errorRequired");
    } else if (!/^[0-9]{10}(-[0-9]{3})?$/.test(taxCode)) {
      nextErrors.taxCode = t("orders:vatInvoices.modal.errorTaxCode");
    }
    if (!companyAddress || companyAddress.length < 5) {
      nextErrors.companyAddress = t("orders:vatInvoices.modal.errorRequired");
    }
    if (!invoiceEmail) {
      nextErrors.invoiceEmail = t("orders:vatInvoices.modal.errorRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoiceEmail)) {
      nextErrors.invoiceEmail = t("orders:vatInvoices.modal.errorEmail");
    }

    return nextErrors;
  };

  const submitVatInvoiceIfNeeded = async (orderId) => {
    if (!needVatInvoice || !orderId) return;
    const payload = {
      orderId: Number(orderId),
      companyName: vatForm.companyName.trim(),
      taxCode: vatForm.taxCode.trim(),
      companyAddress: vatForm.companyAddress.trim(),
      invoiceEmail: vatForm.invoiceEmail.trim(),
    };
    try {
      const invRes = await requestInvoiceApi(payload);
      if (invRes?.errCode !== 0 && invRes?.success !== true) {
        const detail =
          invRes?.errMessage ||
          invRes?.error?.code ||
          t("orders:vatInvoices.modal.errorGeneric");
        showWarningToast(
          t("checkout:vatFallbackWarning", { detail }),
        );
      }
    } catch (invErr) {
      const errData = invErr?.response?.data;
      const issueMsg = Array.isArray(errData?.error?.details) && errData.error.details[0]
        ? `${errData.error.details[0].field}: ${errData.error.details[0].issue}`
        : null;
      const detail =
        issueMsg ||
        errData?.errMessage ||
        errData?.error?.code ||
        t("orders:vatInvoices.modal.errorGeneric");
      showWarningToast(
        t("checkout:vatFallbackWarning", { detail }),
      );
    }
  };
  const isSubmittingRef = useRef(false);
  const orderCompletedRef = useRef(false);
  const pendingPaypalOrderIdRef = useRef(null);
  const idempotencyKeyRef = useRef(generateUuid());

  const checkoutZodSchema = useMemo(
    () => createCheckoutSchema((k) => t(`checkout:${k}`)),
    [t],
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    trigger,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(checkoutZodSchema),
    defaultValues: {
      fullName: user?.username || user?.fullName || "",
      phone: user?.phone || "",
      address: "",
      note: "",
      paymentMethod: "COD",
    },
  });

  const paymentMethod = watch("paymentMethod") || "COD";

  useEffect(() => {
    if (user) {
      const current = getValues();
      if (!current.fullName) {
        setValue("fullName", user.username || user.fullName || "");
      }
      if (!current.phone && user.phone) {
        setValue("phone", user.phone);
      }
    }
  }, [user, getValues, setValue]);

  const createOrderMutation = useMutation({
    mutationFn: ({ orderData, idempotencyKey }) =>
      createOrder(orderData, {
        headers: { "X-Idempotency-Key": idempotencyKey },
      }),
  });

  const loading = createOrderMutation.isPending || isSubmittingRef.current;

  useUnsavedChangesGuard(!loading && !orderCompletedRef.current && isDirty);

  // Redirect if no items
  useEffect(() => {
    if (orderCompletedRef.current) return;
    if (selectedItems.length === 0) {
      showWarningToast(t("checkout:cart.selectAtLeastOne"));
      navigate("/cart");
    }
  }, [selectedItems, navigate, t]);

  const subtotal = useMemo(
    () =>
      selectedItems.reduce((acc, item) => {
        if (item.finalPrice !== undefined && item.finalPrice !== null) {
          return acc + Number(item.finalPrice) * (item.quantity || 0);
        }
        const price = calculateFinalPrice(item.product, item.variant);
        return acc + price * (item.quantity || 0);
      }, 0),
    [selectedItems],
  );

  const voucherDiscount = appliedVoucher
    ? Number(appliedVoucher.discountAmount || 0)
    : 0;
  const subtotalAfterVoucher = Math.max(0, subtotal - voucherDiscount);
  const maxUsablePoints = calculateMaxUsablePoints(
    subtotalAfterVoucher,
    user?.points || 0,
  );
  const effectivePointsUsed = Math.min(
    maxUsablePoints,
    Math.max(0, Math.floor(Number(checkoutState?.pointsUsed || 0))),
  );
  const pointsDiscount = effectivePointsUsed * POINT_VALUE_VND;
  const tierProgress = getTierProgress(user?.points, user?.rank);

  const buildOrderItemsPayload = () =>
    selectedItems.map((item) => {
      const productId =
        item.productId || item.product?.id || item.product?.productId;
      const variantId = item.variantId || item.variant?.id || null;
      let resolvedCartItemId = null;

      if (checkoutMode !== "buy_now" && !String(item.id).startsWith("buynow_")) {
        if (String(item.id).startsWith("guest_")) {
          const matchedServerItem = cartItems.find(
            (c) =>
              !String(c.id).startsWith("guest_") &&
              Number(c.productId) === Number(productId) &&
              (c.variantId || null) === (variantId || null),
          );
          resolvedCartItemId = matchedServerItem?.id || null;
        } else {
          resolvedCartItemId = item.id;
        }
      }

      return {
        productId,
        variantId,
        quantity: item.quantity,
        cartItemId: resolvedCartItemId,
      };
    });

  const handleAfterOrderSuccess = async () => {
    orderCompletedRef.current = true;
    if (checkoutMode === "cart") {
      const syncedToRemove = selectedItems.map((item) => {
        if (!String(item.id).startsWith("guest_")) return item;
        const productId =
          item.productId || item.product?.id || item.product?.productId;
        const variantId = item.variantId || item.variant?.id || null;
        const matched = cartItems.find(
          (c) =>
            Number(c.productId) === Number(productId) &&
            (c.variantId || null) === (variantId || null),
        );
        return matched || item;
      });
      dispatch(removePurchasedItems(syncedToRemove));
    }
    dispatch(clearCheckoutSession());
    try {
      const meRes = await getMeApi();
      if (meRes?.errCode === 0 && meRes?.data) {
        dispatch(setUser(meRes.data));
      }
    } catch {
      // Ignore silent profile refresh errors
    }
  };

  const resolveCheckoutError = (errOrRes) => {
    const code =
      errOrRes?.response?.data?.error?.code ||
      errOrRes?.response?.data?.code ||
      errOrRes?.error?.code ||
      errOrRes?.code;
    if (code === "INVENTORY_OUT_OF_STOCK" || code === "INVENTORY_ITEM_UNAVAILABLE") {
      const msg = i18n.exists(`errors:${code}`)
        ? t(`errors:${code}`)
        : t("checkout:outOfStockBanner");
      setCheckoutBannerError(msg);
      idempotencyKeyRef.current = generateUuid();
      return msg;
    }
    if (code && i18n.exists(`errors:${code}`)) {
      return t(`errors:${code}`);
    }
    return null;
  };

  const submitOrder = async (values) => {
    if (isSubmittingRef.current || createOrderMutation.isPending) return;

    if (!user?.id) {
      showWarningToast(t("errors:UNAUTHORIZED"));
      navigate("/login?redirect=/checkout");
      return;
    }

    if (needVatInvoice) {
      const nextVatErrors = validateVatForm(vatForm);
      setVatErrors(nextVatErrors);
      const firstVatError = Object.values(nextVatErrors)[0];
      if (firstVatError) {
        showErrorToast(firstVatError);
        return;
      }
    }

    setCheckoutBannerError(null);
    isSubmittingRef.current = true;

    try {
      if (checkoutMode !== "buy_now") {
        await waitForGuestCartSync();
      }
      const orderData = {
        userId: user.id,
        shippingAddress: values.address.trim(),
        shippingProvince: values.address.trim(),
        shippingProvider,
        receiverName: values.fullName.trim(),
        receiverPhone: values.phone.trim(),
        paymentMethod: values.paymentMethod,
        note: values.note || "",
        voucherCode: appliedVoucher?.code || null,
        pointsUsed: effectivePointsUsed,
        checkoutMode,
        orderItems: buildOrderItemsPayload(),
      };

      const res = await createOrderMutation.mutateAsync({
        orderData,
        idempotencyKey: idempotencyKeyRef.current,
      });

      if (res && res.errCode === 0) {
        const createdOrderId = res.data?.id ?? res.data?.order?.id;
        await submitVatInvoiceIfNeeded(createdOrderId);
        await handleAfterOrderSuccess();

        if (values.paymentMethod === "VNPAY") {
          const vnpayRes = await createVnpayPaymentApi({
            amount: res.data.totalPrice,
            orderCode: res.data.orderCode,
          });

          if (vnpayRes?.errCode === 0 && vnpayRes.data?.zeroAmountCompleted) {
            showSuccessToast(t("checkout:success.title"));
            navigate("/checkout-success", { state: { order: res.data } });
            return;
          }
          if (vnpayRes?.errCode === 0 && vnpayRes.data?.paymentUrl) {
            window.location.href = vnpayRes.data.paymentUrl;
            return;
          }
          showErrorToast(vnpayRes?.errMessage || t("errors:DEFAULT"));
          navigate(`/checkout-failed/${res.data.orderCode}`);
          return;
        }

        showSuccessToast(t("checkout:success.title"));
        navigate("/checkout-success", { state: { order: res.data } });
      } else {
        idempotencyKeyRef.current = generateUuid();
        const mappedMsg = resolveCheckoutError(res);
        showErrorToast(mappedMsg || res?.errMessage || t("errors:DEFAULT"));
      }
    } catch (error) {
      idempotencyKeyRef.current = generateUuid();
      const mappedMsg = resolveCheckoutError(error);
      if (mappedMsg) {
        showErrorToast(mappedMsg);
      } else {
        showErrorToast(error);
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handlePlaceOrder = () => {
    if (isSubmittingRef.current || createOrderMutation.isPending) return;
    handleSubmit(submitOrder, (validationErrors) => {
      const firstErr = Object.values(validationErrors)[0]?.message;
      if (firstErr) {
        showErrorToast(firstErr);
      }
    })();
  };

  const watchedAddress = watch("address");
  const normalizedProvince = String(watchedAddress || "").trim() || "Ho Chi Minh";
  const [debouncedProvince, setDebouncedProvince] = useState(normalizedProvince);

  // Rotate X-Idempotency-Key whenever core order payload parameters change
  useEffect(() => {
    idempotencyKeyRef.current = generateUuid();
  }, [
    paymentMethod,
    shippingProvider,
    debouncedProvince,
    appliedVoucher?.code,
    effectivePointsUsed,
    selectedItems.length,
  ]);

  const latestCheckoutContextRef = useRef(null);
  useLayoutEffect(() => {
    latestCheckoutContextRef.current = {
      user,
      appliedVoucher,
      effectivePointsUsed,
      checkoutMode,
      shippingProvider,
      shippingProvince: debouncedProvince,
      buildOrderItemsPayload,
    };
  });

  const handlePayPalCreateOrder = async () => {
    const isValid = await trigger(["fullName", "phone", "address"]);
    if (!isValid) {
      const currentErrors = Object.values(errors);
      const msg = currentErrors[0]?.message || t("errors:VALIDATION_ERROR");
      showErrorToast(msg);
      throw new Error(msg);
    }

    if (needVatInvoice) {
      const nextVatErrors = validateVatForm(vatForm);
      setVatErrors(nextVatErrors);
      const firstVatError = Object.values(nextVatErrors)[0];
      if (firstVatError) {
        showErrorToast(firstVatError);
        throw new Error(firstVatError);
      }
    }

    const ctx = latestCheckoutContextRef.current;
    const currentUser = ctx?.user;
    const values = getValues();

    if (!currentUser?.id) {
      showWarningToast(t("errors:UNAUTHORIZED"));
      navigate("/login?redirect=/checkout");
      throw new Error("UNAUTHORIZED");
    }

    if (ctx.checkoutMode !== "buy_now") {
      await waitForGuestCartSync();
    }

    const attemptKey = generateUuid();
    const orderData = {
      userId: currentUser.id,
      shippingAddress: values.address.trim(),
      receiverName: values.fullName.trim(),
      receiverPhone: values.phone.trim(),
      paymentMethod: "PAYPAL",
      shippingProvider: ctx.shippingProvider,
      shippingProvince: ctx.shippingProvince || values.address.trim(),
      note: values.note || "",
      voucherCode: ctx.appliedVoucher?.code || null,
      pointsUsed: ctx.effectivePointsUsed,
      checkoutMode: ctx.checkoutMode,
      orderItems: ctx.buildOrderItemsPayload(),
    };

    const res = await createPaypalOrderApi(orderData, {
      headers: { "X-Idempotency-Key": attemptKey },
    });

    if (res?.errCode === 0 && res?.data?.paypalOrderId && res?.data?.order?.id) {
      pendingPaypalOrderIdRef.current = res.data.order.id;
      return res.data.paypalOrderId;
    }

    const mappedMsg = resolveCheckoutError(res);
    const errMsg = mappedMsg || res?.errMessage || t("errors:DEFAULT");
    showErrorToast(errMsg);
    throw new Error(errMsg);
  };

  const handlePayPalApprove = async (data) => {
    if (isSubmittingRef.current || createOrderMutation.isPending) return;
    if (!user?.id) {
      showWarningToast(t("errors:UNAUTHORIZED"));
      navigate("/login?redirect=/checkout");
      return;
    }

    const orderId = pendingPaypalOrderIdRef.current;
    const paypalOrderId = data?.orderID;
    if (!orderId || !paypalOrderId) {
      showErrorToast(t("errors:DEFAULT"));
      return;
    }

    isSubmittingRef.current = true;
    try {
      const res = await capturePaypalOrderApi(
        { orderId, paypalOrderId },
        {
          headers: {
            "X-Idempotency-Key": `capture_${orderId}_${paypalOrderId}`,
          },
        },
      );
      if (res && res.errCode === 0) {
        pendingPaypalOrderIdRef.current = null;
        await submitVatInvoiceIfNeeded(res.data?.id ?? orderId);
        await handleAfterOrderSuccess();
        showSuccessToast(t("checkout:success.title"));
        navigate("/checkout-success", { state: { order: res.data } });
      } else {
        showErrorToast(res?.errMessage || t("errors:DEFAULT"));
      }
    } catch (error) {
      showErrorToast(error);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedProvince(normalizedProvince);
    }, 350);
    return () => clearTimeout(timer);
  }, [normalizedProvince]);

  const { data: shippingQuoteData = null, isFetching: shippingLoading } = useQuery({
    queryKey: ["shipping", "quote", shippingProvider, debouncedProvince, subtotal],
    queryFn: async () => {
      try {
        const res = await calculateShippingFeeApi({
          provider: shippingProvider,
          province: debouncedProvince,
          orderTotal: subtotal,
        });
        return res?.data ?? res ?? null;
      } catch {
        return null;
      }
    },
    enabled: subtotal > 0,
    staleTime: 60 * 1000,
    retry: false,
  });

  const shippingQuote = subtotal > 0 ? shippingQuoteData : null;

  const fallbackFreeShipThreshold = Number(freeshipMinOrder) || 1000000;
  const fallbackShippingFee =
    subtotal >= fallbackFreeShipThreshold || subtotal === 0
      ? 0
      : Number(defaultShippingFee || 0);

  const effectiveShippingFee = shippingQuote
    ? shippingQuote.isFreeShip
      ? 0
      : Math.max(0, Number(shippingQuote.fee || 0))
    : fallbackShippingFee;
  const mobileVoucherDiscount = appliedVoucher
    ? Number(appliedVoucher.discountAmount || 0)
    : 0;
  const mobileFinalTotal = Math.max(
    0,
    subtotal + effectiveShippingFee - mobileVoucherDiscount - pointsDiscount,
  );
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";

  return (
    <PageShell
      title={t("checkout:title")}
      subtitle={t("checkout:subtitle")}
      backTo="/cart"
      backLabel={t("checkout:backToCart")}
      maxWidthClass="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* 3-Step Checkout Funnel Stepper */}
      <nav
        aria-label={t("checkout:progressAria")}
        className="mb-6 p-3.5 sm:p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 overflow-x-auto"
      >
        <Link
          to="/cart"
          className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
        >
          <span className="size-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <Check className="size-3.5" aria-hidden="true" />
          </span>
          <span>{t("common:nav.cart")}</span>
        </Link>
        <div className="flex-1 h-0.5 bg-emerald-500/40 min-w-[20px]" />
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--accent-primary)] shrink-0">
          <span className="size-6 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center font-mono text-[11px] shrink-0">
            2
          </span>
          <span>{t("checkout:title")}</span>
        </div>
        <div className="flex-1 h-0.5 bg-[var(--border-subtle)] min-w-[20px]" />
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] shrink-0">
          <span className="size-6 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)] flex items-center justify-center font-mono text-[11px] shrink-0">
            3
          </span>
          <span>{t("checkout:stepComplete")}</span>
        </div>
      </nav>

      {checkoutBannerError && (
        <AlertBanner
          variant="error"
          message={checkoutBannerError}
          onRetry={() => navigate("/cart")}
          retryLabel={t("checkout:backToCart")}
          className="mb-6"
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pb-24 lg:pb-0">
        {/* Left: Shipping + Payment + Items + Voucher */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <CheckoutForm
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
            user={user}
          />

          {/* Carrier Selection (Auto-Quoting GHN / GHTK Cards) */}
          <div className="bg-[var(--surface-1)] rounded-xl p-4 sm:p-6 border border-[var(--border-subtle)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Truck className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span>{t("checkout:shipping.title")}</span>
              </h3>
              {shippingLoading && (
                <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  <span>{t("checkout:shipping.calculating")}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "ghn",
                  name: "GHN — Giao Hàng Nhanh",
                  desc: t("checkout:shipping.ghnDesc"),
                },
                {
                  id: "ghtk",
                  name: "GHTK — Giao Hàng Tiết Kiệm",
                  desc: t("checkout:shipping.ghtkDesc"),
                },
              ].map((carrier) => {
                const isSelected = shippingProvider === carrier.id;
                const matchesQuote =
                  isSelected && shippingQuote?.provider?.toLowerCase() === carrier.id;
                return (
                  <button
                    key={carrier.id}
                    type="button"
                    onClick={() => setShippingProvider(carrier.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/50"
                        : "border-[var(--border-subtle)] bg-[var(--surface-0)] hover:border-[var(--accent-primary)]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                        {carrier.name}
                      </span>
                      {isSelected && (
                        <Check className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{carrier.desc}</p>
                    {matchesQuote && (
                      <div className="pt-1 flex items-center justify-between text-xs font-mono">
                        <span className="text-[var(--text-muted)]">
                          {t("checkout:shipping.etaDays", { days: shippingQuote.estimatedDays })}
                        </span>
                        <span className="font-bold text-[var(--accent-primary)]">
                          {shippingQuote.isFreeShip
                            ? t("checkout:freeShipping")
                            : `${Number(shippingQuote.fee || 0).toLocaleString(numLocale)}₫`}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Items list */}
          <div className="bg-[var(--surface-1)] rounded-xl p-4 sm:p-6 border border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
              <FiShoppingBag className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
              <span>{t("checkout:orderItemsTitle", { count: selectedItems.length })}</span>
            </h3>
            <div className="space-y-3">
              {selectedItems.map((item, idx) => {
                const unitPrice = Number(
                  item.finalPrice ??
                    item.price ??
                    calculateFinalPrice(item.product, item.variant),
                );
                return (
                  <div
                    key={item.id || idx}
                    className="flex items-center gap-3.5 p-3 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] min-w-0"
                  >
                    <div className="size-14 sm:size-16 bg-[var(--surface-1)] rounded-lg overflow-hidden shrink-0 border border-[var(--border-subtle)]">
                      <img
                        src={item.variant?.imageUrl || item.variant?.image || item.product?.image}
                        alt={item.product?.name}
                        className="w-full h-full object-contain p-1.5 dark:mix-blend-normal"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] line-clamp-2 break-words">
                        {item.product?.name}
                      </h4>
                      <div className="flex items-center justify-between mt-1.5 gap-2 flex-wrap">
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                          {unitPrice.toLocaleString(numLocale)}₫ × {item.quantity}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold font-mono text-[var(--accent-primary)] tabular-nums">
                          {(unitPrice * Number(item.quantity || 1)).toLocaleString(numLocale)}₫
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* VAT Invoice Request */}
          <div className="bg-[var(--surface-1)] rounded-xl p-4 sm:p-6 border border-[var(--border-subtle)] space-y-4">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={needVatInvoice}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setNeedVatInvoice(checked);
                  if (!checked) setVatErrors({});
                }}
                className="size-4 rounded border-[var(--border-strong)]"
              />
              <span className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <ReceiptText className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span>{t("orders:vatInvoices.modal.title")}</span>
              </span>
            </label>
            {needVatInvoice && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label htmlFor="checkout-vat-company" className="block text-xs font-semibold text-[var(--text-secondary)]">
                    {t("orders:vatInvoices.modal.companyNameLabel")}
                  </label>
                  <input
                    id="checkout-vat-company"
                    type="text"
                    aria-invalid={Boolean(vatErrors.companyName)}
                    placeholder={t("orders:vatInvoices.modal.companyNamePlaceholder")}
                    value={vatForm.companyName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVatForm((p) => ({ ...p, companyName: val }));
                      if (vatErrors.companyName) setVatErrors((p) => ({ ...p, companyName: "" }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-base sm:text-sm rounded-xl border bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors ${
                      vatErrors.companyName
                        ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                        : "border-[var(--border-subtle)]"
                    }`}
                  />
                  {vatErrors.companyName && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {vatErrors.companyName}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor="checkout-vat-taxcode" className="block text-xs font-semibold text-[var(--text-secondary)]">
                    {t("orders:vatInvoices.modal.taxCodeLabel")}
                  </label>
                  <input
                    id="checkout-vat-taxcode"
                    type="text"
                    aria-invalid={Boolean(vatErrors.taxCode)}
                    placeholder={t("orders:vatInvoices.modal.taxCodePlaceholder")}
                    value={vatForm.taxCode}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVatForm((p) => ({ ...p, taxCode: val }));
                      if (vatErrors.taxCode) setVatErrors((p) => ({ ...p, taxCode: "" }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-base sm:text-sm font-mono rounded-xl border bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors ${
                      vatErrors.taxCode
                        ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                        : "border-[var(--border-subtle)]"
                    }`}
                  />
                  {vatErrors.taxCode && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {vatErrors.taxCode}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="checkout-vat-address" className="block text-xs font-semibold text-[var(--text-secondary)]">
                    {t("orders:vatInvoices.modal.companyAddressLabel")}
                  </label>
                  <input
                    id="checkout-vat-address"
                    type="text"
                    aria-invalid={Boolean(vatErrors.companyAddress)}
                    placeholder={t("orders:vatInvoices.modal.companyAddressPlaceholder")}
                    value={vatForm.companyAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVatForm((p) => ({ ...p, companyAddress: val }));
                      if (vatErrors.companyAddress) setVatErrors((p) => ({ ...p, companyAddress: "" }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-base sm:text-sm rounded-xl border bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors ${
                      vatErrors.companyAddress
                        ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                        : "border-[var(--border-subtle)]"
                    }`}
                  />
                  {vatErrors.companyAddress && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {vatErrors.companyAddress}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="checkout-vat-email" className="block text-xs font-semibold text-[var(--text-secondary)]">
                    {t("orders:vatInvoices.modal.invoiceEmailLabel")}
                  </label>
                  <input
                    id="checkout-vat-email"
                    type="email"
                    aria-invalid={Boolean(vatErrors.invoiceEmail)}
                    placeholder={t("orders:vatInvoices.modal.invoiceEmailPlaceholder")}
                    value={vatForm.invoiceEmail}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVatForm((p) => ({ ...p, invoiceEmail: val }));
                      if (vatErrors.invoiceEmail) setVatErrors((p) => ({ ...p, invoiceEmail: "" }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-base sm:text-sm rounded-xl border bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors ${
                      vatErrors.invoiceEmail
                        ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                        : "border-[var(--border-subtle)]"
                    }`}
                  />
                  {vatErrors.invoiceEmail && (
                    <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {vatErrors.invoiceEmail}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Voucher & Loyalty Points Redemption */}
          <div className="bg-[var(--surface-1)] rounded-xl p-4 sm:p-6 border border-[var(--border-subtle)] space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <FiCheckCircle className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <span>{t("checkout:offersTitle")}</span>
              </h3>
              <VoucherSelector
                subtotal={subtotal}
                appliedVoucher={appliedVoucher}
                onApply={(v) => dispatch(applyVoucher(v))}
                onRemove={() => dispatch(removeVoucher())}
              />
            </div>

            <div className="pt-5 border-t border-[var(--border-subtle)] space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FiAward className="text-amber-500 shrink-0" size={18} aria-hidden="true" />
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                      {tierProgress.currentTier.label}
                    </h4>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {tierProgress.points.toLocaleString(numLocale)} pts · 1 pt ={" "}
                      {POINT_VALUE_VND.toLocaleString(numLocale)}₫
                    </p>
                  </div>
                </div>
                {maxUsablePoints > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(setCheckoutPointsUsed(Math.floor(maxUsablePoints / 2)))
                      }
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-secondary)] hover:border-amber-500 cursor-pointer"
                    >
                      50%
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch(
                          setCheckoutPointsUsed(
                            effectivePointsUsed === maxUsablePoints ? 0 : maxUsablePoints,
                          ),
                        )
                      }
                      className="px-3 py-1 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition cursor-pointer"
                    >
                      {effectivePointsUsed === maxUsablePoints
                        ? t("common:actions.reset")
                        : t("checkout:loyaltyMaxBtn", {
                            points: maxUsablePoints.toLocaleString(numLocale),
                          })}
                    </button>
                  </div>
                )}
              </div>

              {maxUsablePoints > 0 && (
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    id="checkout-points-input"
                    type="number"
                    min={0}
                    max={maxUsablePoints}
                    value={effectivePointsUsed}
                    onChange={(e) => {
                      const raw = Math.floor(Number(e.target.value) || 0);
                      dispatch(
                        setCheckoutPointsUsed(
                          Math.min(maxUsablePoints, Math.max(0, raw)),
                        ),
                      );
                    }}
                    className="w-32 px-3 py-2 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] text-base sm:text-sm font-mono font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    -{pointsDiscount.toLocaleString(numLocale)}₫
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Sticky Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 space-y-5">
            <OrderSummary
              selectedItems={selectedItems}
              subtotal={subtotal}
              appliedVoucher={appliedVoucher}
              pointsUsed={effectivePointsUsed}
              pointsDiscount={pointsDiscount}
              shippingQuote={shippingQuote}
              shippingLoading={shippingLoading}
              loading={loading}
              paymentMethod={paymentMethod}
              onPlaceOrder={handlePlaceOrder}
              onPayPalCreateOrder={handlePayPalCreateOrder}
              onPayPalApprove={handlePayPalApprove}
            />
          </div>
        </aside>
      </div>

      {/* Sticky Mobile Place Order Bar */}
      {selectedItems.length > 0 && paymentMethod !== "PAYPAL" && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface-1)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t("checkout:total")}
            </p>
            <p className="text-base font-extrabold font-mono text-[var(--accent-primary)] tabular-nums truncate">
              {mobileFinalTotal.toLocaleString(numLocale)}₫
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handlePlaceOrder}
            aria-label={t("checkout:mobilePlaceOrderAria")}
            className="h-11 px-5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>
              {loading
                ? t("checkout:placingOrder")
                : paymentMethod === "VNPAY"
                  ? t("checkout:payVnpay")
                  : t("checkout:placeOrder")}
            </span>
            {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
          </button>
        </div>
      )}
    </PageShell>
  );
};

export default CheckoutPage;
