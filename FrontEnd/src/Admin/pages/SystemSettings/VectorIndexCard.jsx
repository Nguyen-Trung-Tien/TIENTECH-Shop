import React from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DatabaseZap, RefreshCw, Loader2 } from "lucide-react";
import {
  getVectorStatusApi,
  syncEmbeddings,
  reloadVectorIndexApi,
} from "../../../api/adminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const VectorIndexCard = () => {
  const { t } = useTranslation("features");
  const queryClient = useQueryClient();

  const { data: rawStatus, isLoading } = useQuery({
    queryKey: ["admin-vector-status"],
    queryFn: async () => {
      const res = await getVectorStatusApi();
      return res?.data ?? res ?? null;
    },
    staleTime: 30_000,
    retry: 1,
  });

  const status = rawStatus?.data ?? rawStatus ?? {};
  const indexed = Number(
    status?.counts?.ready ??
      status?.indexStats?.inMemoryCount ??
      status?.indexedCount ??
      status?.indexed ??
      0,
  );
  const total = Number(
    status?.totalActiveProducts ?? status?.totalProducts ?? status?.total ?? 0,
  );
  const missing = Number(
    status?.missingEmbeddings ??
      status?.missing ??
      (total > 0 ? Math.max(0, total - indexed) : 0),
  );

  const syncMutation = useMutation({
    mutationFn: () => syncEmbeddings("missing"),
    onSuccess: () => {
      showSuccessToast(t("adminSmart.vectorStatus.syncSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-vector-status"] });
    },
    onError: () => showErrorToast(t("adminSmart.vectorStatus.syncError")),
  });

  const reloadMutation = useMutation({
    mutationFn: () => reloadVectorIndexApi(),
    onSuccess: () => {
      showSuccessToast(t("adminSmart.vectorStatus.reloadSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-vector-status"] });
    },
    onError: () => showErrorToast(t("adminSmart.vectorStatus.reloadError")),
  });

  return (
    <div className="bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <DatabaseZap className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {t("adminSmart.vectorStatus.title")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {t("adminSmart.vectorStatus.subtitle")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-slate-50 dark:bg-dark-bg/60 border border-slate-200/60 dark:border-dark-border p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t("adminSmart.vectorStatus.indexed")}
          </p>
          <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {isLoading ? "—" : indexed}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-dark-bg/60 border border-slate-200/60 dark:border-dark-border p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t("adminSmart.vectorStatus.totalProducts")}
          </p>
          <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {isLoading ? "—" : total}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 dark:bg-dark-bg/60 border border-slate-200/60 dark:border-dark-border p-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t("adminSmart.vectorStatus.missing")}
          </p>
          <p
            className={`text-lg font-bold tabular-nums mt-0.5 ${
              missing > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-slate-700 dark:text-slate-300"
            }`}
          >
            {isLoading ? "—" : missing}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={syncMutation.isPending}
          onClick={() => syncMutation.mutate()}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
        >
          {syncMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <DatabaseZap className="size-3.5" aria-hidden="true" />
          )}
          <span>{t("adminSmart.vectorStatus.syncBtn")}</span>
        </button>
        <button
          type="button"
          disabled={reloadMutation.isPending}
          onClick={() => reloadMutation.mutate()}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-dark-surface disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw
            className={`size-3.5 ${reloadMutation.isPending ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{t("adminSmart.vectorStatus.reloadBtn")}</span>
        </button>
      </div>
    </div>
  );
};

export default VectorIndexCard;
