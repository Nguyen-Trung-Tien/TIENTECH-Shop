import { XCircle as FiXCircle } from "lucide-react";
import React, { useState, useCallback } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
// Unified notifications via toastHelper
import { Button, PageShell, EmptyState } from "../../components/ui";
import { updateOrderStatus, changePaymentMethod } from "../../api/orderApi";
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
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith("/admin");
  const modal = useModalState();
  const [submitting, setSubmitting] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const invalidateOrders = useInvalidateOrders();
  const cancelOrderMutation = useCancelOrderMutation();

  const { data: order = null, isLoading: loading, refetch } = useOrderDetailQuery(id);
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
      showSuccessToast("Đã hủy đơn hàng thành công!");
      setCancelReason("");
      modal.close();
    } catch (err) {
      showErrorToast(err, "Không thể hủy đơn hàng");
    }
  };

  const handleConfirmReceipt = async () => {
    try {
      setSubmitting(true);
      const res = await updateOrderStatus(id, "completed");
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, "Xác nhận đã nhận hàng thành công!");
        fetchOrderDetail();
      } else {
        showErrorToast(res.errMessage, "Không thể xác nhận nhận hàng");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi khi xác nhận nhận hàng");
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
        showSuccessToast("Đã đổi sang phương thức Giao hàng (COD) thành công!");
        fetchOrderDetail();
      } else {
        showErrorToast(res?.errMessage || "Không thể đổi phương thức thanh toán");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi khi đổi phương thức thanh toán");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepay = async () => {
    if (!order?.orderCode || !order?.totalPrice) {
      showErrorToast("Thông tin đơn hàng không hợp lệ để thanh toán lại!");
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
        showErrorToast(res?.errMessage || res?.message, "Không thể tạo liên kết thanh toán.");
      }
    } catch (err) {
      console.error("Repay error:", err);
      showErrorToast(err, "Lỗi kết nối khi tạo liên kết thanh toán");
    }
  };

  

  const handleSubmitReturn = async ({ selectedItems, returnReason }) => {
    if (submitting) return;
    if (!returnReason?.trim()) return showWarningToast("Vui lòng nhập lý do trả hàng");
    if (!selectedItems?.length) return showWarningToast("Vui lòng chọn ít nhất một sản phẩm");
    setSubmitting(true);
    try {
      await Promise.all(selectedItems.map((itemId) => requestReturn(itemId, returnReason)));
      showSuccessToast("Gửi yêu cầu trả hàng thành công!");
      modal.close();
      fetchOrderDetail();
    } catch (err) {
      showErrorToast(err, "Một số sản phẩm không thể gửi yêu cầu trả hàng");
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
        showSuccessToast(res.errMessage, "Đã thu hồi yêu cầu trả hàng thành công!");
        fetchOrderDetail();
      } else {
        showErrorToast(res.errMessage, "Không thể thu hồi yêu cầu trả hàng");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi khi thu hồi yêu cầu trả hàng");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <OrderDetailSkeleton />;
  }

  if (!order) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-surface-50 dark:bg-dark-bg p-6">
        <div className="bg-white dark:bg-dark-surface rounded-[32px] p-12 text-center shadow-soft max-w-md">
          <FiXCircle className="text-5xl text-danger mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold text-surface-900 dark:text-white mb-2">
            Không tìm thấy đơn hàng
          </h2>
          <Button onClick={() => window.history.back()}>QUAY LẠI</Button>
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
        backText={isAdmin ? "quản lý" : "lịch sử"}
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
                  showSuccessToast("Đã thu hồi các yêu cầu trả hàng thành công!");
                  fetchOrderDetail();
                })
                .catch((err) => showErrorToast(err, "Lỗi khi thu hồi yêu cầu trả hàng"))
                .finally(() => setSubmitting(false));
            }}
            onPrintInvoice={() => printInvoice(order)}
          />
        </div>
      </div>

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
        title="Xác nhận hủy đơn hàng"
        message={`Bạn có chắc chắn muốn hủy đơn hàng #${order.orderCode || order.id}? Hành động này không thể hoàn tác.`}
        confirmText="Hủy đơn hàng"
        cancelText="Đóng"
        variant="danger"
        loading={cancelOrderMutation.isPending}
      >
        <div className="mt-3 text-left">
          <label
            htmlFor="order-detail-cancel-reason"
            className="block text-xs font-semibold text-surface-600 dark:text-dark-text-secondary mb-1.5"
          >
            Lý do hủy đơn (tùy chọn)
          </label>
          <textarea
            id="order-detail-cancel-reason"
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="VD: Đổi ý, muốn thay đổi sản phẩm hoặc địa chỉ..."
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
      title={`Chi tiết đơn hàng #${order.orderCode || order.id}`}
      subtitle="Theo dõi tiến trình giao hàng và thông tin thanh toán."
    >
      {content}
    </AccountLayout>
  );
};

export default OrderDetail;
