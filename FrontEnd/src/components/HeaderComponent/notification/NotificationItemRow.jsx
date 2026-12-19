import { useTranslation } from "react-i18next";
import React from "react";
import {
  Package,
  Tag,
  Shield,
  Info,
  Copy,
  Check,
  ExternalLink,
  Trash2,
} from "lucide-react";
import {
  extractVoucherCode,
  formatRelativeTimeVi,
} from "../../../utils/notificationHelpers";
import { getNotificationTypeMeta } from "./notificationBellMeta";

const TypeIcon = ({ iconType }) => {
  switch (iconType) {
    case "order":
      return <Package className="size-[18px]" />;
    case "promotion":
      return <Tag className="size-[18px]" />;
    case "security":
      return <Shield className="size-[18px]" />;
    default:
      return <Info className="size-[18px]" />;
  }
};

const NotificationItemRow = ({
  notification,
  copiedCode,
  onSelect,
  onCopyVoucher,
  onNavigateLink,
  onDelete,
}) => {
  const { t } = useTranslation("common");
  const n = notification;
  const meta = getNotificationTypeMeta(n.type);
  const voucherCode =
    extractVoucherCode(`${n.title} ${n.message}`) || n.metadata?.voucherCode;

  return (
    <div
      onClick={() => onSelect(n)}
      className={`px-4 py-3.5 flex gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group relative ${
        !n.isRead ? "bg-blue-50/55 dark:bg-blue-500/[0.08]" : ""
      }`}
    >
      {/* Subtle left unread indicator bar */}
      {!n.isRead && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-blue-600 dark:bg-blue-400"
        />
      )}

      <div
        className={`size-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.bg}`}
      >
        <TypeIcon iconType={meta.iconType} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {t(meta.badgeKey)}
          </span>
          <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
            {formatRelativeTimeVi(n.createdAt)}
          </span>
        </div>

        <h4
          className={`text-[13px] leading-snug line-clamp-1 break-words [overflow-wrap:anywhere] ${
            !n.isRead
              ? "font-semibold text-slate-900 dark:text-white"
              : "font-medium text-slate-600 dark:text-slate-300"
          }`}
          title={n.title}
        >
          {n.title}
        </h4>

        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed break-words [overflow-wrap:anywhere]">
          {n.message}
        </p>

        <div className="flex flex-wrap items-center gap-2 mt-2">
          {voucherCode && (
            <button
              type="button"
              onClick={(e) => onCopyVoucher(e, voucherCode)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-[11px] font-semibold font-mono border border-rose-200/70 dark:border-rose-500/25 transition-colors cursor-pointer"
              title={t("notificationsWidget.copyVoucherTitle")}
            >
              {copiedCode === voucherCode ? (
                <Check className="size-3" />
              ) : (
                <Copy className="size-3" />
              )}
              {copiedCode === voucherCode
                ? t("notificationsWidget.copiedShort")
                : t("notificationsWidget.voucherCodeLabel", { code: voucherCode })}
            </button>
          )}

          {n.type === "order" && n.link && (
            <button
              type="button"
              onClick={(e) => onNavigateLink(e, n)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/25 text-[11px] font-semibold border border-blue-200/60 dark:border-blue-500/25 transition-colors cursor-pointer"
            >
              <Package className="size-3" /> {t("notificationsWidget.viewOrder")}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(n);
            }}
            className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            {t("notificationsWidget.viewDetail")}
          </button>

          {n.link && n.type !== "order" && (
            <button
              type="button"
              onClick={(e) => onNavigateLink(e, n)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t("notificationsWidget.goToPage")} <ExternalLink className="size-3" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end justify-between shrink-0 py-0.5">
        {!n.isRead ? (
          <span className="size-2 rounded-full bg-blue-600 dark:bg-blue-400" />
        ) : (
          <span className="size-2" />
        )}

        <button
          type="button"
          onClick={(e) => onDelete(e, n.id)}
          className="size-7 rounded-lg text-slate-300 dark:text-slate-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer"
          title={t("notificationsWidget.deleteAria")}
          aria-label={t("notificationsWidget.deleteAria")}
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
};

export default NotificationItemRow;
