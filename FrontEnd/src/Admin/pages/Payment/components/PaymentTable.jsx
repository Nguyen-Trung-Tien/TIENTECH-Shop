import { useTranslation } from "react-i18next";
import React from "react";
import {
  Calendar,
  User,
  Info,
  CheckCircle2,
  ArrowLeft,
  Trash2,
} from "lucide-react";
import {
  STATUS_LABELS,
  METHOD_BADGE,
  formatPaymentTxnCode,
} from "./paymentConstants";
import { Badge, EmptyState } from "../../../../components/ui";
import UnifiedSpinner from "../../../../components/Loading/UnifiedSpinner";

const PaymentTable = ({
  payments,
  loading,
  onSelectPayment,
  onCompletePayment,
  onRefundPayment,
  onDeletePayment,
}) => {
  const { t } = useTranslation("admin");
  const getBadgeVariant = (status) => {
    switch (status) {
      case "completed":
        return "success";
      case "pending":
        return "warning";
      case "failed":
        return "danger";
      case "refunded":
        return "neutral";
      default:
        return "secondary";
    }
  };

  return (
    <div className="overflow-x-auto adm-scrollbar">
      <table className="w-full text-left border-collapse min-w-[720px] md:min-w-full">
        <thead>
          <tr className="bg-[var(--adm-surface-2)]/60 border-b border-[var(--adm-border)]">
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
              Giao dịch
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
              Mã GD
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
              Khách hàng
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">
              Số tiền
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center">
              Phương thức
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center">
              Trạng thái
            </th>
            <th className="px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center print:hidden">
              Hành động
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--adm-border)]">
          {loading ? (
            <tr>
              <td colSpan="7" className="px-6 py-20 text-center">
                <div className="flex flex-col items-center justify-center gap-2.5">
                  <UnifiedSpinner size="md" variant="primary" />
                  <p className="text-xs font-medium text-[var(--adm-text-3)]">
                    {t("payments.loadingTable")}
                  </p>
                </div>
              </td>
            </tr>
          ) : payments.length === 0 ? (
            <tr>
              <td colSpan="7" className="px-6 py-14 text-center">
                <EmptyState
                  title={t("payments.emptyTitle")}
                  description={t("payments.emptyDesc")}
                  size="sm"
                />
              </td>
            </tr>
          ) : (
            payments.map((p) => (
              <tr
                key={p.id}
                className="hover:bg-[var(--adm-surface-2)]/60 transition-colors group"
              >
                <td className="px-4 py-3">
                  <p className="text-xs font-semibold adm-mono text-[var(--adm-text-1)] mb-0.5">
                    #{p.order?.orderCode || p.id}
                  </p>
                  <div className="flex items-center gap-1.5 text-[10px] adm-mono text-[var(--adm-text-3)]">
                    <Calendar className="size-3" />
                    {new Date(p.createdAt).toLocaleDateString("vi-VN")}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <p className="text-[11px] adm-mono font-semibold text-[var(--adm-accent)] bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] px-2 py-0.5 rounded inline-block">
                    {formatPaymentTxnCode(p)}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="size-8 bg-[var(--adm-surface-2)] border border-[var(--adm-border)] rounded-md flex items-center justify-center text-[var(--adm-text-3)] shrink-0">
                      <User className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--adm-text-1)] leading-tight truncate">
                        {p.user?.username || t("payments.anonymous")}
                      </p>
                      <p className="text-[11px] text-[var(--adm-text-3)] truncate">
                        {p.user?.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="text-xs font-semibold adm-mono text-[var(--adm-emerald)]">
                    {Number(p.amount).toLocaleString("vi-VN")} ₫
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider border ${
                      METHOD_BADGE[p.method] ||
                      "bg-[var(--adm-surface-2)] border-[var(--adm-border)] text-[var(--adm-text-2)]"
                    }`}
                  >
                    {p.method}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <Badge variant={getBadgeVariant(p.status)} size="sm">
                    {STATUS_LABELS[p.status]?.textKey
                      ? t(STATUS_LABELS[p.status].textKey)
                      : STATUS_LABELS[p.status]?.text || p.status}
                  </Badge>
                  {p.status === "refunded" && (p.refundNote || p.note) && (
                    <p
                      className="text-[10px] text-[var(--adm-rose)] italic mt-1 max-w-[150px] truncate mx-auto"
                      title={p.refundNote || p.note}
                    >
                      &ldquo;{p.refundNote || p.note}&rdquo;
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 print:hidden">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectPayment(p)}
                      aria-label={t("payments.viewReceiptAria")}
                      className="size-8 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] flex items-center justify-center hover:bg-[var(--adm-accent-solid)] hover:text-white hover:border-transparent transition-colors cursor-pointer"
                    >
                      <Info className="size-3.5" />
                    </button>

                    {p.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => onCompletePayment(p.id)}
                        aria-label={t("payments.completeAria")}
                        className="size-8 rounded-md bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)] border border-[var(--adm-emerald)]/20 flex items-center justify-center hover:bg-[var(--adm-emerald)] hover:text-white transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" />
                      </button>
                    )}

                    {["completed", "refund_pending"].includes(p.status) && (
                      <button
                        type="button"
                        onClick={() => onRefundPayment(p.id)}
                        aria-label={t("payments.refundAria")}
                        className="size-8 rounded-md bg-[var(--adm-amber-soft)] text-[var(--adm-amber)] border border-[var(--adm-amber)]/20 flex items-center justify-center hover:bg-[var(--adm-amber)] hover:text-white transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="size-3.5" />
                      </button>
                    )}

                    {!["completed", "refund_pending", "refunded"].includes(p.status) && (
                      <button
                        type="button"
                        onClick={() => onDeletePayment(p.id)}
                        aria-label={t("payments.deleteAria")}
                        className="size-8 rounded-md bg-[var(--adm-rose-soft)] text-[var(--adm-rose)] border border-[var(--adm-rose)]/20 flex items-center justify-center hover:bg-[var(--adm-rose)] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PaymentTable;
