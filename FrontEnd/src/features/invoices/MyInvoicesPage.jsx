import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  ReceiptText,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  PencilLine,
  ArrowRight,
  Building2,
  Mail,
  MapPin,
  Calendar,
} from "lucide-react";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import {
  StatCard,
  Tabs,
  Card,
  CardContent,
  StatusBadge,
  AlertBanner,
  CopyableText,
  Button,
  EmptyState,
  FilteredEmptyState,
  ErrorState,
  Skeleton,
} from "../../components/ui";
import { InvoiceRequestModal } from "../../components/Order/InvoiceRequestModal";
import AppPagination from "../../components/Pagination/Pagination";
import { listMyInvoicesApi } from "../../api/invoiceApi";
import { formatCurrency } from "../../utils/format";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

const PAGE_SIZE = 8;

const INVOICE_STATUS_MAP = {
  requested: { labelKey: "orders:vatInvoices.status.requested", variant: "warning" },
  issued: { labelKey: "orders:vatInvoices.status.issued", variant: "success" },
  rejected: { labelKey: "orders:vatInvoices.status.rejected", variant: "danger" },
};

const MyInvoicesPage = () => {
  const { t, i18n } = useTranslation(["orders", "common"]);
  const dateLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editingInvoice, setEditingInvoice] = useState(null);

  useDocumentMeta({
    title: t("orders:vatInvoices.title"),
    description: t("orders:vatInvoices.subtitle"),
    canonicalPath: "/my-invoices",
  });

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["my-invoices", statusFilter, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await listMyInvoicesApi({
        status: statusFilter,
        page,
        limit: PAGE_SIZE,
      });
      const payload = res?.data ?? res;
      return {
        items: Array.isArray(payload?.items) ? payload.items : [],
        pagination: payload?.pagination ?? { page: 1, totalPages: 1, total: 0 },
        counts: payload?.counts ?? { all: 0, requested: 0, issued: 0, rejected: 0 },
      };
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };
  const counts = useMemo(
    () => data?.counts ?? { all: 0, requested: 0, issued: 0, rejected: 0 },
    [data?.counts],
  );

  const tabs = useMemo(
    () => [
      {
        key: "all",
        label: t("orders:vatInvoices.tabs.all"),
        icon: ReceiptText,
        count: counts.all,
      },
      {
        key: "requested",
        label: t("orders:vatInvoices.tabs.requested"),
        icon: Clock,
        count: counts.requested,
      },
      {
        key: "issued",
        label: t("orders:vatInvoices.tabs.issued"),
        icon: CheckCircle2,
        count: counts.issued,
      },
      {
        key: "rejected",
        label: t("orders:vatInvoices.tabs.rejected"),
        icon: XCircle,
        count: counts.rejected,
      },
    ],
    [t, counts],
  );

  const handleStatusChange = (next) => {
    setStatusFilter(next);
    setPage(1);
  };

  const handleResubmitted = () => {
    queryClient.invalidateQueries({ queryKey: ["my-invoices"] });
  };

  return (
    <AccountLayout
      title={t("orders:vatInvoices.title")}
      subtitle={t("orders:vatInvoices.subtitle")}
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{t("orders:vatInvoices.refresh")}</span>
        </Button>
      }
    >
      <div className="space-y-5 min-w-0">
        {/* KPI Summary Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label={t("orders:vatInvoices.stats.total")}
            value={counts.all}
            icon={ReceiptText}
            tone="primary"
            onClick={() => handleStatusChange("all")}
          />
          <StatCard
            label={t("orders:vatInvoices.stats.requested")}
            value={counts.requested}
            icon={Clock}
            tone="warning"
            onClick={() => handleStatusChange("requested")}
          />
          <StatCard
            label={t("orders:vatInvoices.stats.issued")}
            value={counts.issued}
            icon={CheckCircle2}
            tone="success"
            onClick={() => handleStatusChange("issued")}
          />
          <StatCard
            label={t("orders:vatInvoices.stats.rejected")}
            value={counts.rejected}
            icon={XCircle}
            tone="danger"
            onClick={() => handleStatusChange("rejected")}
          />
        </div>

        {/* Status Filter Tabs */}
        <Tabs items={tabs} activeKey={statusFilter} onChange={handleStatusChange} />

        {/* Content States */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-6 w-28 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            message={t("orders:vatInvoices.loadError")}
            onRetry={() => refetch()}
            retryLabel={t("orders:vatInvoices.retry")}
          />
        ) : items.length === 0 ? (
          statusFilter !== "all" ? (
            <FilteredEmptyState
              title={t("orders:vatInvoices.emptyFilteredTitle")}
              description={t("orders:vatInvoices.emptyFilteredDesc")}
              onReset={() => handleStatusChange("all")}
              resetLabel={t("orders:vatInvoices.resetFilter")}
            />
          ) : (
            <EmptyState
              icon={ReceiptText}
              title={t("orders:vatInvoices.emptyTitle")}
              description={t("orders:vatInvoices.emptyDesc")}
              actionText={t("orders:vatInvoices.goToOrders")}
              actionTo="/orders"
            />
          )
        ) : (
          <div className="space-y-4">
            {items.map((inv) => {
              const orderCode = inv.order?.orderCode || `#${inv.orderId}`;
              return (
                <Card key={inv.id} className="overflow-hidden">
                  <CardContent className="p-5 space-y-4">
                    {/* Header row */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            {t("orders:vatInvoices.orderLabel")}:
                          </span>
                          <Link
                            to={`/orders-detail/${inv.orderId}`}
                            className="font-mono text-sm font-bold text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1"
                          >
                            <span>{orderCode}</span>
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                          </Link>
                          {inv.order?.totalPrice !== undefined && (
                            <span className="text-xs font-mono font-semibold text-[var(--text-secondary)]">
                              • {formatCurrency(inv.order.totalPrice)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5" aria-hidden="true" />
                          <span>
                            {t("orders:vatInvoices.requestedAt")}:{" "}
                            {inv.createdAt ? new Date(inv.createdAt).toLocaleString(dateLocale) : "—"}
                          </span>
                        </p>
                      </div>
                      <StatusBadge map={INVOICE_STATUS_MAP} status={inv.status} className="shrink-0" />
                    </div>

                    {/* Company Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Building2 className="size-4 text-[var(--text-muted)] mt-0.5 shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-bold text-[var(--text-primary)] break-words">
                            {inv.companyName}
                          </p>
                          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] mt-0.5">
                            <span>{t("orders:vatInvoices.taxCode")}:</span>
                            <CopyableText text={inv.taxCode} className="font-mono font-semibold" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs text-[var(--text-secondary)] min-w-0">
                        <p className="flex items-start gap-2">
                          <Mail className="size-3.5 text-[var(--text-muted)] mt-0.5 shrink-0" aria-hidden="true" />
                          <span className="break-all">
                            <span className="font-medium text-[var(--text-primary)]">
                              {t("orders:vatInvoices.email")}:
                            </span>{" "}
                            {inv.invoiceEmail}
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <MapPin className="size-3.5 text-[var(--text-muted)] mt-0.5 shrink-0" aria-hidden="true" />
                          <span className="break-words">
                            <span className="font-medium text-[var(--text-primary)]">
                              {t("orders:vatInvoices.address")}:
                            </span>{" "}
                            {inv.companyAddress}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Admin Feedback Banner */}
                    {inv.status === "issued" && (
                      <AlertBanner
                        variant="success"
                        title={t("orders:vatInvoices.issuedBannerTitle")}
                        message={
                          inv.issuedAt
                            ? `${t("orders:vatInvoices.issuedBannerDesc")} (${t("orders:vatInvoices.issuedAt")}: ${new Date(inv.issuedAt).toLocaleString(dateLocale)})`
                            : t("orders:vatInvoices.issuedBannerDesc")
                        }
                      />
                    )}

                    {inv.status === "rejected" && (
                      <AlertBanner
                        variant="error"
                        title={t("orders:vatInvoices.rejectedBannerTitle")}
                        message={inv.rejectReason || t("orders:vatInvoices.noRejectReason")}
                      />
                    )}

                    {inv.status === "requested" && (
                      <AlertBanner
                        variant="warning"
                        title={t("orders:vatInvoices.requestedBannerTitle")}
                        message={t("orders:vatInvoices.requestedBannerDesc")}
                      />
                    )}

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Link
                        to={`/orders-detail/${inv.orderId}`}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
                      >
                        {t("orders:vatInvoices.viewOrder")}
                      </Link>

                      {inv.status === "issued" && inv.invoiceUrl && (
                        <a
                          href={inv.invoiceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                          <span>{t("orders:vatInvoices.downloadPdf")}</span>
                        </a>
                      )}

                      {inv.status === "rejected" && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setEditingInvoice(inv)}
                          className="inline-flex items-center gap-1.5"
                        >
                          <PencilLine className="size-3.5" aria-hidden="true" />
                          <span>{t("orders:vatInvoices.editAndResubmit")}</span>
                        </Button>
                      )}

                      {inv.status === "requested" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingInvoice(inv)}
                          className="inline-flex items-center gap-1.5"
                        >
                          <PencilLine className="size-3.5" aria-hidden="true" />
                          <span>{t("orders:vatInvoices.editRequest")}</span>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <AppPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
          loading={isLoading}
          className="flex items-center justify-center gap-2 pt-2"
        />
      </div>

      <InvoiceRequestModal
        open={Boolean(editingInvoice)}
        onClose={() => setEditingInvoice(null)}
        orderId={editingInvoice?.orderId}
        existingInvoice={editingInvoice}
        onSubmitted={handleResubmitted}
      />
    </AccountLayout>
  );
};

export default MyInvoicesPage;
