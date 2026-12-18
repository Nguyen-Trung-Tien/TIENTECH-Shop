import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw as FiRotateCcw } from "lucide-react";
import { ConfirmModal } from "../ui";
import { formatCurrency } from "../../utils/format";

const RETURN_REASONS = [
  "Sản phẩm bị lỗi/hỏng",
  "Giao sai sản phẩm",
  "Sản phẩm không giống mô tả",
  "Không còn nhu cầu sử dụng",
  "Lý do khác",
];

/**
 * Shared Order Return Modal used by both OrderPage and OrderDetail.
 * Manages selected item IDs and return reason internally.
 */
const OrderReturnModal = ({
  isOpen,
  onClose,
  onConfirm,
  order,
  initialSelectedItems = [],
  submitting = false,
}) => {
  const { t } = useTranslation("orders");
  const reasons = t("returnModal.reasons", { returnObjects: true });
  const returnReasons = Array.isArray(reasons) ? reasons : [];
  const [selectedItems, setSelectedItems] = useState([]);
  const [returnReason, setReturnReason] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedItems(initialSelectedItems);
      setReturnReason("");
    }
  }, [isOpen, order?.id, initialSelectedItems]);

  if (!order) return null;

  const toggleItem = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={() => onConfirm({ selectedItems, returnReason: returnReason.trim() })}
      title={t("returnModal.title")}
      confirmText={t("returnModal.confirmText")}
      variant="primary"
      loading={submitting}
      confirmDisabled={selectedItems.length === 0 || !returnReason.trim()}
      icon={FiRotateCcw}
      iconClassName="bg-amber-50 text-amber-500 border-amber-100"
    >
      <div className="mb-6 text-left w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-[0.2em]">
              {t("returnModal.selectItems")}
            </p>
            <p className="text-[10px] font-bold text-primary dark:text-brand bg-primary/5 dark:bg-brand/10 px-2 py-1 rounded-lg">
              {t("returnModal.selectedCount", { count: selectedItems.length })}
            </p>
          </div>
          <div className="max-h-60 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {order.orderItems
              ?.filter(
                (item) => !item.returnStatus || item.returnStatus === "none"
              )
              .map((item) => (
                <label
                  key={item.id}
                  className={`group flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedItems.includes(item.id)
                      ? "bg-primary/5 dark:bg-brand/10 border-primary dark:border-brand shadow-sm"
                      : "bg-white dark:bg-dark-bg border-slate-100 dark:border-dark-border hover:border-slate-200 dark:hover:border-dark-text-secondary"
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      className="peer size-5 rounded-lg border-slate-200 text-primary focus:ring-primary/20 transition-all cursor-pointer"
                      checked={selectedItems.includes(item.id)}
                      onChange={() => toggleItem(item.id)}
                    />
                  </div>
                  <div className="size-12 rounded-xl bg-slate-50 dark:bg-dark-surface p-1 border border-slate-100 dark:border-dark-border shrink-0 group-hover:scale-110 transition-transform">
                    <img
                      src={item.image}
                      alt=""
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-bold text-slate-700 dark:text-white truncate block">
                      {item.productName}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {t("returnModal.qtyAndPrice", { qty: item.quantity, price: formatCurrency(item.price) })}
                    </span>
                  </div>
                </label>
              ))}
          </div>
        </div>

        <div className="space-y-4">
          <p className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-[0.2em]">
            {t("returnModal.reasonLabel")} <span className="text-red-500">*</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {returnReasons.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setReturnReason(reason)}
                className={`px-4 py-3 rounded-xl text-left text-[11px] font-bold transition-all border cursor-pointer ${
                  returnReason === reason
                    ? "bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-[1.02]"
                    : "bg-slate-50 dark:bg-dark-bg border-slate-100 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:border-slate-200"
                }`}
              >
                {reason}
              </button>
            ))}
          </div>
          <div className="relative">
            <textarea
              rows={3}
              className="w-full bg-slate-50 dark:bg-dark-bg border border-slate-100 dark:border-dark-border rounded-2xl p-4 text-sm font-medium dark:text-white outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/40 transition-all placeholder:text-slate-300 resize-none"
              placeholder={t("returnModal.detailPlaceholder")}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            />
            <div className="absolute bottom-3 right-3 text-[10px] font-black text-slate-300 uppercase tracking-widest">
              {t("returnModal.required")}
            </div>
          </div>
        </div>
      </div>
    </ConfirmModal>
  );
};

export default OrderReturnModal;
