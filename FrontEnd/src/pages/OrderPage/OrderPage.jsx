import { Eye as FiEye, Clock as FiClock, CheckCircle2 as FiCheckCircle, HelpCircle as FiHelpCircle, Truck as FiTruck, XCircle as FiXCircle, Box as FiBox, AlertTriangle as FiAlertTriangle, RefreshCw as FiRefreshCw, List as FiList, RotateCcw as FiRotateCcw, Check as FiCheck } from "lucide-react";
import React, { useState, useCallback } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { m as Motion } from "framer-motion";

import { EmptyState, Tabs } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import ConfirmDialog from "../../components/shared/ConfirmDialog";
import { updateOrderStatus } from "../../api/orderApi";
import { addCart, getAllCartItems } from "../../api/cartApi";
import { setCartItems } from "../../redux/cartSlice";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";
import AppPagination from "../../components/Pagination/Pagination";
import { statusMap, paymentStatusMap } from "../../utils/StatusMap";
import { getProductImage, handleImageError } from "../../utils/imageHelper";
import { StatusBadge } from "../../components/ui";
import ReviewModal from "../../components/ReviewComponent/ReviewModal";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { OrderCardSkeleton } from "../../components/Loading";
import OrderReturnModal from "../../components/Order/OrderReturnModal";
import { useModalState } from "../../features/shared/hooks/useModalState";
import {
  useUserOrdersQuery,
  useInvalidateOrders,
  useCancelOrderMutation,
} from "../../features/shared/queries/orderQueries";

const STATUS_TABS = [
  { key: "all", label: "Tất cả", icon: FiList },
  { key: "pending", label: "Chờ xác nhận", icon: FiClock },
  { key: "shipped", label: "Đang giao", icon: FiTruck },
  { key: "completed", label: "Hoàn thành", icon: FiCheckCircle },
  { key: "cancelled", label: "Đã hủy", icon: FiXCircle },
];

const OrderPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const activeTab = searchParams.get("tab") || "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [receivingId, setReceivingId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const modal = useModalState();
  const invalidateOrders = useInvalidateOrders();
  const cancelOrderMutation = useCancelOrderMutation();
  const limit = 5;
  const filterStatus = activeTab === "all" ? "" : activeTab;

  const { data: ordersRes, isLoading, isFetching, refetch } = useUserOrdersQuery(
    user?.id,
    page,
    limit,
    filterStatus
  );
  const orders = ordersRes?.data || [];
  const totalPages = ordersRes?.pagination?.totalPages || 1;
  const loading = isLoading || isFetching;

  const fetchOrders = useCallback(() => {
    invalidateOrders();
    refetch();
  }, [invalidateOrders, refetch]);

  const setPage = useCallback(
    (nextPage) => {
      const params = new URLSearchParams(searchParams);
      if (nextPage <= 1) params.delete("page");
      else params.set("page", String(nextPage));
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const handleTabSelect = (tabKey) => {
    const params = new URLSearchParams(searchParams);
    if (tabKey === "all") params.delete("tab");
    else params.set("tab", tabKey);
    params.delete("page");
    setSearchParams(params);
  };

  const handleReceiveOrder = async (id) => {
    setReceivingId(id);
    try {
      const res = await updateOrderStatus(id, "completed");
      if (res?.errCode === 0) {
        showSuccessToast(res?.errMessage, "Xác nhận đã nhận hàng thành công!");
        fetchOrders(page, activeTab);
      } else {
        showErrorToast(res?.errMessage, "Không thể xác nhận nhận hàng");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi khi xác nhận nhận hàng");
    } finally {
      setReceivingId(null);
    }
  };

  const handleReorder = async (order) => {
    const items = Array.isArray(order?.orderItems) ? order.orderItems : [];
    if (items.length === 0) {
      showWarningToast("Đơn hàng này không có sản phẩm để mua lại.");
      return;
    }

    setReorderingId(order.id);
    let addedCount = 0;
    try {
      for (const item of items) {
        if (!item?.productId) continue;
        try {
          const res = await addCart({
            productId: item.productId,
            variantId: item.variantId || null,
            quantity: Math.max(1, Number(item.quantity) || 1),
          });
          if (res?.errCode === 0) addedCount += 1;
        } catch {
          // Skip out-of-stock or discontinued items
        }
      }

      if (addedCount > 0) {
        const cartRes = await getAllCartItems(1, 100);
        if (cartRes?.errCode === 0 && Array.isArray(cartRes.data)) {
          dispatch(setCartItems(cartRes.data));
        }
        showSuccessToast(
          `Đã thêm ${addedCount}/${items.length} sản phẩm vào giỏ hàng!`
        );
        navigate("/cart");
      } else {
        showWarningToast(
          "Các sản phẩm trong đơn này hiện đã hết hàng hoặc ngừng kinh doanh."
        );
      }
    } catch (err) {
      showErrorToast(err, "Không thể thêm sản phẩm vào giỏ hàng");
    } finally {
      setReorderingId(null);
    }
  };

  const handleCancelOrder = async () => {
    const orderToCancel = modal.payload;
    if (!orderToCancel) return;
    try {
      await cancelOrderMutation.mutateAsync({
        orderId: orderToCancel.id,
        reason: cancelReason.trim(),
      });
      showSuccessToast("Đã hủy đơn hàng thành công!");
      setCancelReason("");
      modal.close();
    } catch (err) {
      showErrorToast(err, "Không thể hủy đơn hàng");
    }
  };

  const handleReturnOrder = async ({ selectedItems, returnReason }) => {
    const orderToReturn = modal.payload;
    if (!orderToReturn) return;
    if (!returnReason?.trim()) return showWarningToast("Vui lòng nhập lý do trả hàng");
    if (!selectedItems?.length) return showWarningToast("Vui lòng chọn sản phẩm");
    setSubmitting(true);
    try {
      const { requestReturn } = await import("../../api/orderItemApi");
      await Promise.all(selectedItems.map((itemId) => requestReturn(itemId, returnReason)));
      showSuccessToast("Đã gửi yêu cầu trả hàng thành công!");
      fetchOrders();
    } catch (err) {
      showErrorToast(err, "Không thể gửi yêu cầu trả hàng");
    } finally {
      modal.close();
      setSubmitting(false);
    }
  };

  const openReviewModal = (order) => modal.open("review", order);

  const formatCurrency = (v) => (Number(v) || 0).toLocaleString("vi-VN") + " ₫";

  return (
    <AccountLayout
      title="Đơn hàng của tôi"
      subtitle="Theo dõi và quản lý lịch sử mua hàng của bạn."
    >
      <div className="flex flex-wrap items-center justify-end gap-2.5 mb-4">
        <Link
          to="/support-tickets"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary/5 dark:bg-brand/10 border border-primary/15 dark:border-brand/20 rounded-xl text-xs font-bold text-primary dark:text-brand hover:bg-primary/10 transition-all"
        >
          <FiHelpCircle size={14} /> Hỗ trợ & Phản hồi
        </Link>
        <button
          type="button"
          onClick={() => fetchOrders(page, activeTab)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 min-h-[38px] px-4 py-2 bg-white dark:bg-dark-surface border border-surface-200 dark:border-dark-border rounded-xl text-xs font-semibold text-surface-600 dark:text-dark-text-secondary hover:text-primary dark:hover:text-brand hover:border-primary/30 transition-all group active:scale-95 cursor-pointer"
        >
          {loading ? (
            <UnifiedSpinner size="xs" variant="primary" />
          ) : (
            <FiRefreshCw className="group-hover:rotate-180 transition-transform duration-500" />
          )}
          <span>Làm mới</span>
        </button>
      </div>

        {/* Compact Tabs */}
        <Tabs
          items={STATUS_TABS}
          activeKey={activeTab}
          onChange={handleTabSelect}
          className="mb-6"
        />

        {loading ? (
          <OrderCardSkeleton count={3} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={FiBox}
            title="Không có đơn hàng"
            description="Danh sách hiện đang trống ở trạng thái này."
            actionLabel="Tiếp tục mua sắm"
            onAction={() => navigate("/products")}
          />
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <Motion.div
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={o.id}
                className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/60 dark:border-dark-border shadow-sm hover:shadow-md dark:hover:shadow-none transition-all duration-300 overflow-hidden"
              >
                {/* Order Top Bar */}
                <div className="px-5 py-3.5 bg-slate-50/50 dark:bg-dark-bg/50 border-b border-slate-100 dark:border-dark-border flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-slate-900 dark:text-white bg-white dark:bg-dark-bg px-3 py-1.5 rounded-lg border border-slate-200 dark:border-dark-border shadow-sm">
                      #{o.orderCode || `DH${o.id}`}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-dark-text-secondary font-medium flex items-center gap-1.5">
                      <FiClock />{" "}
                      {new Date(o.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      map={statusMap}
                      status={o.status}
                      className="text-[10px] px-3 py-1 font-bold uppercase rounded-lg"
                    />
                    <StatusBadge
                      map={paymentStatusMap}
                      status={o.paymentStatus}
                      className="text-[10px] px-3 py-1 font-bold uppercase rounded-lg"
                    />
                  </div>
                </div>

                {/* Order Status Stepper Progress */}
                {o.status !== "cancelled" && o.status !== "cancel_requested" && (
                  <div className="px-5 py-3 bg-slate-50/80 dark:bg-dark-bg/40 border-b border-slate-100 dark:border-dark-border">
                    <div className="flex items-center justify-between max-w-xl mx-auto">
                      {[
                        { key: "pending", label: "Chờ xử lý" },
                        { key: "confirmed", label: "Đã xác nhận" },
                        { key: "shipped", label: "Đang giao" },
                        { key: "completed", label: "Hoàn thành" },
                      ].map((step, idx, arr) => {
                        const stepOrder = ["pending", "confirmed", "processing", "shipped", "delivered", "completed"];
                        const normalizedStatus = o.status === "shipping" ? "shipped" : o.status;
                        const currentIdx = stepOrder.indexOf(normalizedStatus);
                        const stepIdx = stepOrder.indexOf(step.key);
                        const isDone = currentIdx >= stepIdx;

                        return (
                          <React.Fragment key={step.key}>
                            <div className="flex flex-col items-center gap-1">
                              <div
                                className={`size-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                                  isDone
                                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                                    : "bg-slate-200 dark:bg-dark-border text-slate-400 dark:text-dark-text-secondary"
                                }`}
                              >
                                {isDone ? <FiCheck className="size-3.5" /> : idx + 1}
                              </div>
                              <span
                                className={`text-[9px] font-bold uppercase tracking-wider ${
                                  isDone ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-dark-text-secondary"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                            {idx < arr.length - 1 && (
                              <div
                                className={`flex-1 h-0.5 mx-2 -mt-4 transition-all ${
                                  currentIdx > stepIdx ? "bg-emerald-500" : "bg-slate-200 dark:bg-dark-border"
                                }`}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="p-4 sm:p-5">
                  <div className="space-y-4">
                    {o.orderItems?.map((i) => {
                      return (
                        <div key={i.id} className="flex flex-col gap-3">
                          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center min-w-0">
                            <div className="size-16 bg-slate-50 dark:bg-dark-bg rounded-xl border border-slate-100 dark:border-dark-border p-2 shrink-0 flex items-center justify-center overflow-hidden">
                              <img
                                src={getProductImage(i)}
                                alt={i.productName || "Sản phẩm"}
                                onError={handleImageError}
                                className="w-full h-full object-contain dark:mix-blend-normal"
                                loading="lazy"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4
                                className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 sm:line-clamp-1 hover:text-primary dark:hover:text-brand transition-colors cursor-pointer break-words [overflow-wrap:anywhere]"
                                onClick={() =>
                                  navigate(`/orders-detail/${o.id}`)
                                }
                              >
                                {i.productName}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-[11px] font-medium text-slate-400 dark:text-dark-text-secondary">
                                <span>
                                  Số lượng:{" "}
                                  <span className="text-slate-900 dark:text-white font-bold">
                                    {i.quantity}
                                  </span>
                                </span>
                                <div className="size-1 bg-slate-200 dark:bg-dark-border rounded-full hidden sm:block"></div>
                                <span>
                                  Đơn giá:{" "}
                                  <span className="text-slate-900 dark:text-white font-bold">
                                    {formatCurrency(i.price)}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>
                          {i.returnStatus !== "none" && i.returnReason && (
                            <div className="sm:ml-20 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 rounded-xl break-words [overflow-wrap:anywhere]">
                              <p className="text-[9px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest mb-1 flex items-center gap-2">
                                <FiRefreshCw size={10} /> Lý do trả hàng
                              </p>
                              <p className="text-xs text-amber-700 dark:text-amber-300 font-medium italic">
                                "{i.returnReason}"
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Order Footer */}
                  <div className="mt-6 pt-5 border-t border-slate-100 dark:border-dark-border flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left w-full sm:w-auto">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-wider mb-0.5">
                        Tổng thanh toán
                      </p>
                      <span className="text-xl font-bold text-primary dark:text-brand">
                        {formatCurrency(o.totalPrice)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => navigate(`/orders-detail/${o.id}`)}
                        className="flex-1 sm:flex-none h-10 px-5 bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-dark-border transition-all flex items-center justify-center gap-2"
                      >
                        <FiEye size={16} /> Chi tiết
                      </button>

                      {o.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelReason("");
                            modal.open("cancel", o);
                          }}
                          className="flex-1 sm:flex-none h-10 px-5 bg-rose-50 dark:bg-rose-900/10 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-900/20 transition-all flex items-center justify-center gap-2 border border-rose-100 dark:border-rose-900/30 cursor-pointer"
                        >
                          <FiXCircle size={16} /> Hủy đơn
                        </button>
                      )}

                      {o.status === "delivered" && (
                        <button
                          disabled={receivingId === o.id}
                          onClick={() => handleReceiveOrder(o.id)}
                          className="flex-1 sm:flex-none h-10 px-5 bg-primary dark:bg-brand text-white rounded-xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-brand/80 transition-all shadow-md shadow-primary/20 dark:shadow-none flex items-center justify-center gap-2"
                        >
                          {receivingId === o.id ? (
                            <FiRefreshCw className="animate-spin" />
                          ) : (
                            <FiCheckCircle size={16} />
                          )}{" "}
                          Nhận hàng
                        </button>
                      )}

                      {["delivered", "completed"].includes(o.status) && (
                        <>
                          <button
                            type="button" onClick={() => modal.open("return", o)}
                            className="flex-1 sm:flex-none h-10 px-5 bg-warning text-white rounded-xl text-xs font-bold hover:bg-amber-600 transition-all shadow-md shadow-warning/20 dark:shadow-none flex items-center justify-center gap-2"
                          >
                            <FiRotateCcw size={16} /> Trả hàng
                          </button>
                          <button
                            onClick={() => openReviewModal(o)}
                            className="flex-1 sm:flex-none h-10 px-5 bg-emerald-500 dark:bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 dark:hover:bg-emerald-700 transition-all shadow-md shadow-emerald-500/20 dark:shadow-none flex items-center justify-center gap-2"
                          >
                            <FiCheckCircle size={16} /> Đánh giá
                          </button>
                        </>
                      )}

                      {["delivered", "completed", "cancelled"].includes(o.status) && (
                        <button
                          type="button"
                          disabled={reorderingId === o.id}
                          onClick={() => handleReorder(o)}
                          className="flex-1 sm:flex-none h-10 px-5 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <FiRefreshCw className={reorderingId === o.id ? "animate-spin" : ""} size={15} />
                          Mua lại
                        </button>
                      )}
                    </div>
                  </div>
                  {/* Cancel Reason Display in List */}
                  {o.cancelReason && (
                    <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/20 rounded-xl">
                      <p className="text-[9px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                        <FiAlertTriangle size={10} /> Lý do hủy đơn
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-300 font-medium italic break-words [overflow-wrap:anywhere]">
                        "{o.cancelReason}"
                      </p>
                    </div>
                  )}
                </div>
              </Motion.div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex justify-center">
            <AppPagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              loading={loading}
            />
          </div>
        )}

      <ReviewModal
        isOpen={modal.isOpen("review")}
        onClose={modal.close}
        order={modal.isOpen("review") ? modal.payload : null}
        onReviewSuccess={fetchOrders}
      />

      <ConfirmDialog
        isOpen={modal.isOpen("cancel")}
        onClose={() => !cancelOrderMutation.isPending && modal.close()}
        onConfirm={handleCancelOrder}
        title="Xác nhận hủy đơn hàng"
        message={`Bạn có chắc chắn muốn hủy đơn hàng #${modal.payload?.orderCode || modal.payload?.id || ""}?`}
        confirmText="Hủy đơn hàng"
        cancelText="Đóng"
        variant="danger"
        loading={cancelOrderMutation.isPending}
      >
        <div className="mt-3 text-left">
          <label
            htmlFor="order-page-cancel-reason"
            className="block text-xs font-semibold text-surface-600 dark:text-dark-text-secondary mb-1.5"
          >
            Lý do hủy đơn (tùy chọn)
          </label>
          <textarea
            id="order-page-cancel-reason"
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="VD: Đổi ý, đặt nhầm sản phẩm..."
            className="w-full rounded-xl border border-surface-200 dark:border-dark-border bg-surface-50 dark:bg-dark-bg px-3 py-2 text-sm text-surface-900 dark:text-white focus:border-primary outline-none resize-none"
          />
        </div>
      </ConfirmDialog>

      <OrderReturnModal
        isOpen={modal.isOpen("return")}
        onClose={modal.close}
        onConfirm={handleReturnOrder}
        order={modal.isOpen("return") ? modal.payload : null}
        submitting={submitting}
      />
    </AccountLayout>
  );
};

export default OrderPage;
