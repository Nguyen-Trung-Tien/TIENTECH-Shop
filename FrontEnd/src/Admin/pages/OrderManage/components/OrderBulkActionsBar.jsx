import React from "react";
import { useTranslation } from "react-i18next";
import { RefreshCcw, X } from "lucide-react";

const OrderBulkActionsBar = ({
  selectedCount,
  maxBatchSize = 50,
  onOpenBulkModal,
  onClearSelection,
}) => {
  const { t } = useTranslation("admin");
  if (selectedCount === 0) return null;

  const exceedsLimit = selectedCount > maxBatchSize;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-primary/5 dark:bg-primary/10 border border-primary/20 rounded-xl transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 text-xs font-bold text-slate-700 dark:text-slate-200">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-primary animate-pulse" />
          <span>
            {t("ordersUi.bulk.selectedCountPrefix", "Đã chọn")}{" "}
            <strong className="text-primary font-black">{selectedCount}</strong>{" "}
            {t("ordersUi.bulk.selectedCountSuffix", "đơn hàng")}
          </span>
        </div>
        {exceedsLimit && (
          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
            {t("ordersUi.bulk.maxLimitHint", {
              max: maxBatchSize,
              defaultValue: `Tối đa ${maxBatchSize} đơn mỗi lần`,
            })}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          disabled={exceedsLimit}
          onClick={onOpenBulkModal}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer shadow-xs active:scale-95"
        >
          <RefreshCcw className="size-3.5" aria-hidden="true" />
          <span>{t("ordersUi.bulk.updateBtn", "Cập nhật trạng thái")}</span>
        </button>

        <button
          type="button"
          onClick={onClearSelection}
          className="size-8 rounded-lg bg-slate-200/80 dark:bg-dark-card border border-transparent dark:border-dark-border text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          title={t("ordersUi.bulk.clearSelection", "Bỏ chọn tất cả")}
          aria-label={t("ordersUi.bulk.clearSelection", "Bỏ chọn tất cả")}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default OrderBulkActionsBar;
