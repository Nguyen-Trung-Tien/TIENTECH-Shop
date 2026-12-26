import { XCircle as FiXCircle, ReceiptText, ExternalLink } from "lucide-react";
import React, { useState, useCallback } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
// Unified notifications via toastHelper
import { Button, PageShell, EmptyState, ErrorState, Card, CardContent, StatusBadge, AlertBanner } from "../../components/ui";
import { getInvoiceByOrderApi } from "../../api/invoiceApi";
import { InvoiceRequestModal } from "../../components/Order/InvoiceRequestModal";
import { updateOrderStatus, changePaymentMethod } from "../../api/orderApi";
import { addCart, getAllCartItems } from "../../api/cartApi";
import { setCartItems } from "../../redux/cartSlice";
import { requestReturn, cancelReturnRequest } from "../../api/orderItemApi";
import { createVnpayPaymentApi } from "../../api/paymentApi";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";
import ReviewModal from "../../components/ReviewComponent/ReviewModal";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { printInvoice } from "./printInvoice";
import OrderDetailHeader from "./components/OrderDetailHeader";
import OrderDetailStepper from "./components/OrderDetailStepper";
import CancellationReason from "./components/CancellationReason";
import DeliveryInfo from "./components/DeliveryInfo";
import OrderItemsList from "./components/OrderItemsList";
import PaymentSummary from "./components/PaymentSummary";
import OrderActions from "./components/OrderActions";
import OrderReturnModal from "../../components/Order/OrderReturnModal";
import ConfirmDialog from "../../components/shared/ConfirmDialog";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import { useModalState } from "../../features/shared/hooks/useModalState";
import {
  useOrderDetailQuery,
  useInvalidateOrders,
  useCancelOrderMutation,
} from "../../features/shared/queries/orderQueries";
import OrderDetailSkeleton from "./components/OrderDetailSkeleton";

const OrderDetail = () => {
  const { t } = useTranslation("orders");
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isAdmin = location.pathname.startsWith("/admin");
  const modal = useModalState();
  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const queryClient = useQueryClient();
  const invalidateOrders = useInvalidateOrders();
  const cancelOrderMutation = useCancelOrderMutation();

  const { data: order = null, isLoading: loading, isError, error: orderError, refetch } = useOrderDetailQuery(id);
  const { data: orderInvoice = null } = useQuery({
    queryKey: ["order-invoice", id],
    enabled: Boolean(id) && !isAdmin,
    queryFn: async () => {
      const res = await getInvoiceByOrderApi(id);
      return res?.data ?? res ?? null;
    },
  });
  const fetchOrderDetail = useCallback(() => {
    invalidateOrders();
    refetch();
  }, [invalidateOrders, refetch]);

  const handleCancelOrder = async () => {
    try {
      await cancelOrderMutation.mutateAsync({
        orderId: id,
        reason: cancelReason.trim(),
      });
      showSuccessToast(t("actions.cancelSuccess"));
      setCancelReason("");
      modal.close();
    } catch (err) {
      showErrorToast(err, t("list.cancelError"));
    }
  };

  const handleConfirmReceipt = async () => {
    try {
      setSubmitting(true);
      const res = await updateOrderStatus(id, "completed");
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("list.receiveSuccess"));
        fetchOrderDetail();
      } else {
        showErrorToast(res.errMessage, t("list.receiveFailed"));
      }
    } catch (err) {
      showErrorToast(err, t("list.receiveError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeToCod = async () => {
    if (!order?.id) return;
    setSubmitting(true);
    try {
      const res = await changePaymentMethod(order.id, "cod");
      if (res && res.errCode === 0) {
        showSuccessToast(t("detail.codSwitchSuccess"));
        fetchOrderDetail();
      } else {
        showErrorToast(res?.errMessage || t("detail.codSwitchFailed"));
      }
    } catch (err) {
      showErrorToast(err, t("detail.codSwitchError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepay = async () => {
    if (!order?.orderCode || !order?.totalPrice) {
      showErrorToast(t("detail.repayInvalidOrder"));
      return;
    }

    try {
      const res = await createVnpayPaymentApi({
        amount: Number(order.totalPrice),
        orderCode: order.orderCode,
      });
      if (res?.errCode === 0 && res.data?.paymentUrl) {
        window.location.href = res.data.paymentUrl;
      } else {
        showErrorToast(res?.errMessage || res?.message, t("detail.repayCreateFailed"));
      }
    } catch (err) {
      console.error("Repay error:", err);
      showErrorToast(err, t("detail.repayError"));
    }
  };

  

  const handleSubmitReturn = async ({ selectedItems, returnReason }) => {
    if (submitting) return;
    if (!returnReason?.trim()) return showWarningToast(t("list.returnReasonRequired"));
    if (!selectedItems?.length) return showWarningToast(t("list.returnItemsRequired"));
    setSubmitting(true);
    try {
      await Promise.all(selectedItems.map((itemId) => requestReturn(itemId, returnReason)));
      showSuccessToast(t("list.returnSuccess"));
      modal.close();
      fetchOrderDetail();
    } catch (err) {
      showErrorToast(err, t("list.returnError"));
    } finally {
      setSubmitting(false);
    }
  };

  const isWithin12Hours = (dateString) => {
    if (!dateString) return false;
    const requestedAt = new Date(dateString);
    const now = new Date();
    const diffHours = (now - requestedAt) / (1000 * 60 * 60);
    return diffHours <= 12;
  };

  const handleCancelReturn = async (itemId) => {
    try {
      setSubmitting(true);
      const res = await cancelReturnRequest(itemId);
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("detail.recallReturnSuccess"));
        fetchOrderDetail();
      } else {
        showErrorToast(res.errMessage, t("detail.recallReturnFailed"));
      }
    } catch (err) {
      showErrorToast(err, t("detail.recallReturnError"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <OrderDetailSkeleton />;
  }

  if (isError && !order) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[var(--surface-0)] p-6">
        <div className="max-w-md w-full">
          <ErrorState
            title={t("detail.loadErrorTitle", { defaultValue: "Không thể tải chi tiết đơn hàng" })}
            description={orderError?.message || t("detail.loadErrorDesc", { defaultValue: "Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại." })}
            retryText={t("common:actions.retry", { defaultValue: "Thử lại" })}
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[var(--surface-0)] p-6">
        <div className="bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl p-10 text-center max-w-md">
          <FiXCircle className="size-10 text-danger mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold text-surface-900 dark:text-white mb-2">
            {t("detail.notFound")}
          </h2>
          <Button onClick={() => window.history.back()}>{t("detail.back")}</Button>
        </div>
      </div>
    );
  }

  const isCancelled =
    order.status === "cancelled" || order.status === "cancel_requested";

  const content = (
    <div className="min-w-0">
      <OrderDetailHeader
        orderCode={order.orderCode}
        createdAt={order.createdAt}
        status={order.status}
        paymentStatus={order.paymentStatus}
        submitting={submitting || cancelOrderMutation.isPending}
        onBack={() =>
          isAdmin ? navigate("/admin/orders") : navigate("/orders")
        }
        backText={isAdmin ? t("detail.backAdmin") : t("detail.backHistory")}
      />

      <OrderDetailStepper orderStatus={order.status} />

      <CancellationReason
        isCancelled={isCancelled}
        cancelReason={order.cancelReason}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 print:block">
        <div className="lg:col-span-8 space-y-6 sm:space-y-8 print:w-full print:space-y-6 min-w-0">
          <DeliveryInfo order={order} />
          <OrderItemsList
            order={order}
            onOpenReturnModal={(itemId) =>
              modal.open("return", itemId)
            }
            onCancelReturn={handleCancelReturn}
          />
        </div>

        <div className="lg:col-span-4 space-y-6 sm:space-y-8 print:w-full print:space-y-6 min-w-0">
          <PaymentSummary order={order} onRepay={handleRepay} onChangeToCod={handleChangeToCod} changingMethod={submitting} />
          <OrderActions
            order={order}
            submitting={submitting || cancelOrderMutation.isPending}
            onOpenCancelModal={() => {
              setCancelReason("");
              modal.open("cancel");
            }}
            onConfirmReceipt={handleConfirmReceipt}
            onOpenReviewModal={() => modal.open("review")}
            onOpenReturnModal={() => modal.open("return", null)}
            onRecallAllReturns={() => {
              const recallableItems = order.orderItems.filter(
                (item) =>
                  item.returnStatus === "requested" &&
                  isWithin12Hours(item.returnRequestedAt),
              );
              setSubmitting(true);
              Promise.all(
                recallableItems.map((item) => cancelReturnRequest(item.id)),
              )
                .then(() => {
                  showSuccessToast(t("detail.recallAllSuccess"));
                  fetchOrderDetail();
                })
                .catch((err) => showErrorToast(err, t("detail.recallReturnError")))
                .finally(() => setSubmitting(false));
            }}
            onPrintInvoice={() => printInvoice(order)}
            isAdmin={isAdmin}
            reordering={reordering}
            onReorder={async () => {
              const items = Array.isArray(order?.orderItems) ? order.orderItems : [];
              if (items.length === 0) {
                showWarningToast(t("list.reorderNoItems"));
                return;
              }
              setReordering(true);
              let addedCount = 0;
              try {
                for (const it of items) {
                  if (!it?.productId) continue;
                  try {
                    const res = await addCart({
                      productId: it.productId,
                      variantId: it.variantId || null,
                      quantity: Math.max(1, Number(it.quantity) || 1),
                    });
                    if (res?.errCode === 0) addedCount += 1;
                  } catch {
                    // skip unavailable item
                  }
                }
                if (addedCount > 0) {
                  const cartRes = await getAllCartItems(1, 100);
                  if (cartRes?.errCode === 0 && Array.isArray(cartRes.data)) {
                    dispatch(setCartItems(cartRes.data));
                  }
                  showSuccessToast(
                    t("list.reorderSuccess", { added: addedCount, total: items.length }),
                  );
                  navigate("/cart");
                } else {
                  showWarningToast(t("list.reorderAllUnavailable"));
                }
              } catch (err) {
                showErrorToast(err, t("list.reorderError"));
              } finally {
                setReordering(false);
              }
            }}
          />
          {!isAdmin && (
            <Card className="print:hidden">
              <CardContent className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                    <ReceiptText className="size-4 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span>{t("vatInvoices.title")}</span>
                  </div>
                  {orderInvoice?.status && (
                    <StatusBadge
                      map={{
                        requested: { labelKey: "orders:vatInvoices.status.requested", variant: "warning" },
                        issued: { labelKey: "orders:vatInvoices.status.issued", variant: "success" },
                        rejected: { labelKey: "orders:vatInvoices.status.rejected", variant: "danger" },
                      }}
                      status={orderInvoice.status}
                    />
                  )}
                </div>
                {orderInvoice?.status === "rejected" && orderInvoice?.rejectReason && (
                  <AlertBanner
                    variant="error"
                    title={t("vatInvoices.rejectedBannerTitle")}
                    message={orderInvoice.rejectReason}
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  {orderInvoice?.status === "issued" && orderInvoice?.invoiceUrl ? (
                    <a
                      href={orderInvoice.invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      <span>{t("vatInvoices.downloadPdf")}</span>
                    </a>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setInvoiceModalOpen(true)}
                      className="inline-flex items-center gap-1.5"
                    >
                      <ReceiptText className="size-3.5" aria-hidden="true" />
                      <span>
                        {orderInvoice ? t("vatInvoices.viewBtn") : t("vatInvoices.requestBtn")}
                      </span>
                    </Button>
                  )}
                  <Link
                    to="/my-invoices"
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline ml-auto"
                  >
                    {t("vatInvoices.manageLink")}
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <InvoiceRequestModal
        open={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        orderId={order.id}
        existingInvoice={orderInvoice}
        onSubmitted={() => {
          queryClient.invalidateQueries({ queryKey: ["order-invoice", id] });
          queryClient.invalidateQueries({ queryKey: ["my-invoices"] });
        }}
      />

      <OrderReturnModal
        isOpen={modal.isOpen("return")}
        onClose={modal.close}
        onConfirm={handleSubmitReturn}
        order={order}
        initialSelectedItems={modal.payload ? [modal.payload] : []}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={modal.isOpen("cancel")}
        onClose={() => !cancelOrderMutation.isPending && modal.close()}
        onConfirm={handleCancelOrder}
        title={t("actions.cancelTitle")}
        message={t("detail.cancelConfirmMessage", { code: order.orderCode || order.id })}
        confirmText={t("actions.cancelOrder")}
        cancelText={t("list.closeBtn")}
        variant="danger"
        loading={cancelOrderMutation.isPending}
      >
        <div className="mt-3 text-left">
          <label
            htmlFor="order-detail-cancel-reason"
            className="block text-xs font-semibold text-surface-600 dark:text-dark-text-secondary mb-1.5"
          >
            {t("list.cancelReasonOptional")}
          </label>
          <textarea
            id="order-detail-cancel-reason"
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder={t("detail.cancelReasonPlaceholder")}
            className="w-full rounded-xl border border-surface-200 dark:border-dark-border bg-surface-50 dark:bg-dark-bg px-3 py-2 text-sm text-surface-900 dark:text-white focus:border-primary outline-none resize-none"
          />
        </div>
      </ConfirmDialog>

      <ReviewModal
        isOpen={modal.isOpen("review")}
        onClose={modal.close}
        order={order}
        onReviewSuccess={fetchOrderDetail}
      />
    </div>
  );

  if (isAdmin) {
    return (
      <div className="flex-1 bg-surface-50 dark:bg-dark-bg py-6 sm:py-10 md:py-12 transition-colors duration-300">
        <div className="container-custom">{content}</div>
      </div>
    );
  }

  return (
    <AccountLayout
      title={t("detail.title", { code: order.orderCode || order.id })}
      subtitle={t("detail.subtitle")}
    >
      {content}
    </AccountLayout>
  );
};

export default OrderDetail;
