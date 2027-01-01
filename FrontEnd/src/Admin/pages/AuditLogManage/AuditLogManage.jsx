import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { RefreshCw, Search, ShieldAlert, ChevronDown, ChevronUp } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { ErrorState } from "../../../components/shared";
import AppPagination from "../../../components/Pagination/Pagination";
import { getAdminAuditLogsApi } from "../../../api/phase1AdminApi";

const AuditLogManage = () => {
  const { t } = useTranslation(["features", "common"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") || "";
  const statusFilter = searchParams.get("status") || "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [expandedId, setExpandedId] = useState(null);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "" || v === "all" || (k === "page" && Number(v) <= 1)) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    setSearchParams(next, { replace: true });
  };

  const setSearch = (val) => updateParams({ q: val, page: 1 });
  const setStatusFilter = (val) => updateParams({ status: val, page: 1 });
  const setPage = (val) => updateParams({ page: val });

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-audit-logs", statusFilter, search, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminAuditLogsApi({
        page,
        limit: 25,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  return (
    <AdminPageShell
      title={t("features:adminAuditLogs.title")}
      subtitle={t("features:adminAuditLogs.subtitle")}
      actions={
        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? t("common:loading", "Đang tải...") : t("features:adminAuditLogs.refresh")}
        </button>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex gap-1.5">
            {[
              { k: "all", label: t("features:adminAuditLogs.allActions") },
              { k: "SUCCESS", label: "SUCCESS" },
              { k: "FAILED", label: "FAILED" },
            ].map((s) => (
              <button
                key={s.k}
                type="button"
                onClick={() => {
                  setStatusFilter(s.k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === s.k
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("features:adminAuditLogs.searchPlaceholder")}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
        </div>
      }
    >
      <div className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip">
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8">
            <ErrorState message={t("features:adminAuditLogs.loadError")} onRetry={refetch} />
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldAlert className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("features:adminAuditLogs.empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="py-3 px-4">{t("features:adminAuditLogs.table.time")}</th>
                  <th className="py-3 px-4">{t("features:adminAuditLogs.table.action")}</th>
                  <th className="py-3 px-4">{t("features:adminAuditLogs.table.admin")}</th>
                  <th className="py-3 px-4">{t("features:adminAuditLogs.table.status")}</th>
                  <th className="py-3 px-4">{t("features:adminAuditLogs.table.ip")}</th>
                  <th className="py-3 px-4 text-right">{t("features:adminAuditLogs.table.details")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {items.map((log) => {
                  const isOpen = expandedId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-[var(--adm-surface-2)]/40">
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString("vi-VN")}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[var(--adm-text-1)]">
                          {log.action}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                          {log.admin?.email || (log.adminId ? `Admin #${log.adminId}` : "Hệ thống")}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                              String(log.status || "").toUpperCase() === "SUCCESS"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {String(log.status || "").toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[var(--adm-text-3)]">
                          {log.ipAddress || "—"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : log.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border border-[var(--adm-border)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                          >
                            {isOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                            JSON
                          </button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[var(--adm-surface-2)]/40">
                          <td colSpan={6} className="p-4 space-y-3">
                            {(log.reason || log.userAgent) && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                {log.reason && (
                                  <div className="p-2.5 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
                                    <span className="font-semibold text-[var(--adm-text-2)]">Lý do: </span>
                                    <span className="text-[var(--adm-text-1)] break-words">{log.reason}</span>
                                  </div>
                                )}
                                {log.userAgent && (
                                  <div className="p-2.5 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
                                    <span className="font-semibold text-[var(--adm-text-2)]">Thiết bị / User-Agent: </span>
                                    <span className="font-mono text-[11px] text-[var(--adm-text-3)] break-all">{log.userAgent}</span>
                                  </div>
                                )}
                              </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div className="p-3 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border)] overflow-x-auto">
                                <div className="font-semibold text-[var(--adm-text-2)] mb-1">Previous State</div>
                                <pre className="font-mono text-[11px] text-[var(--adm-text-1)]">
                                  {JSON.stringify(log.previousState ?? null, null, 2)}
                                </pre>
                              </div>
                              <div className="p-3 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border)] overflow-x-auto">
                                <div className="font-semibold text-[var(--adm-text-2)] mb-1">New State</div>
                                <pre className="font-mono text-[11px] text-[var(--adm-text-1)]">
                                  {JSON.stringify(log.newState ?? null, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="pb-4">
          <AppPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </div>
    </AdminPageShell>
  );
};

export default AuditLogManage;
