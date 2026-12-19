import { useTranslation } from "react-i18next";
import { ChevronDown as FiChevronDown, X as FiX } from "lucide-react";
import React, { useState } from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import MediaThumb from "../../../components/MediaThumb";

const OrderItemsPreview = ({ items, formatCurrency }) => {
  const { t } = useTranslation("admin");
  const [showPopover, setShowPopover] = useState(false);

  if (!items || items.length === 0) {
    return (
      <span className="text-slate-400 text-xs font-medium">
        {t("ordersUi.noProducts")}
      </span>
    );
  }

  const firstItem = items[0];
  const remainingCount = items.length - 1;

  return (
    <div className="relative min-w-[200px] max-w-[260px]">
      <div className="flex items-center gap-2.5 p-1.5 bg-slate-50/80 dark:bg-dark-bg/60 rounded-lg border border-slate-100 dark:border-dark-border/80">
        <MediaThumb
          src={firstItem.image}
          alt={firstItem.productName}
          variant="table"
          fallbackType="product"
        />
        <div className="min-w-0 flex-1">
          <p
            className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug"
            title={firstItem.productName}
          >
            {firstItem.productName}
          </p>
          <p className="text-[10px] font-medium font-mono tabular-nums text-slate-400 dark:text-dark-text-secondary mt-0.5 flex items-center gap-1.5 flex-wrap">
            <span>
              SL: <span className="font-bold text-primary">x{firstItem.quantity}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span>{formatCurrency(firstItem.price)}</span>
          </p>
        </div>
      </div>

      {remainingCount > 0 && (
        <div className="mt-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowPopover(!showPopover);
            }}
            className="w-full px-2.5 py-1 bg-primary/5 hover:bg-primary/10 text-primary rounded-lg text-[10px] font-bold flex items-center justify-between transition-all cursor-pointer border border-primary/20"
          >
            <span>{t("ordersUi.moreProducts", { count: remainingCount })}</span>
            <span className="text-[9px] underline flex items-center gap-0.5">
              {t("ordersUi.viewAll")} <FiChevronDown className="size-3" />
            </span>
          </button>

          <AnimatePresence>
            {showPopover && (
              <Motion.div
                initial={{ opacity: 0, y: 5, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 5, scale: 0.95 }}
                className="absolute left-0 top-full mt-1.5 w-72 bg-white dark:bg-dark-surface rounded-2xl shadow-2xl border border-slate-200 dark:border-dark-border p-3 z-50 space-y-2 max-h-64 overflow-y-auto custom-scrollbar text-left"
              >
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-dark-border text-[10px] font-black uppercase text-slate-400">
                  <span>{t("ordersUi.allProductsCount", { count: items.length })}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowPopover(false);
                    }}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <FiX size={14} />
                  </button>
                </div>
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-1.5 bg-slate-50 dark:bg-dark-bg rounded-xl border border-slate-100 dark:border-dark-border"
                  >
                    <MediaThumb
                      src={item.image}
                      alt={item.productName}
                      variant="tableCompact"
                      fallbackType="product"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-1"
                        title={item.productName}
                      >
                        {item.productName}
                      </p>
                      <p className="text-[10px] font-mono tabular-nums text-slate-400 font-medium flex items-center gap-1.5">
                        <span>
                          SL: <span className="font-bold text-primary">x{item.quantity}</span>
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">|</span>
                        <span>{formatCurrency(item.price)}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </Motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
};

export default OrderItemsPreview;
