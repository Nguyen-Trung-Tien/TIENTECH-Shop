import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isAdminRole, hasPermission } from "../../../utils/rbac";
import {
  Sparkles,
  ArrowRight,
  AlertTriangle,
  XCircle,
  Boxes,
  ShoppingCart,
  ArrowLeftRight,
  ShieldCheck,
  DatabaseZap,
  TicketPercent,
  FileText,
  BarChart3,
  Loader2,
} from "lucide-react";
import { buildAdminSmartSuggestions } from "../../utils/smartSuggestions";
import { getVectorStatusApi, syncEmbeddings } from "../../../api/adminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const ACTION_ICON_MAP = {
  cancelOrders: XCircle,
  returnOrders: AlertTriangle,
  lowStock: Boxes,
  abandonedCarts: ShoppingCart,
  pendingTradeIns: ArrowLeftRight,
  inRepairWarranties: ShieldCheck,
  missingEmbeddings: DatabaseZap,
  createVoucher: TicketPercent,
  createArticle: FileText,
  viewForecast: BarChart3,
};

const PRIORITY_STYLES = {
  critical: {
    badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20",
    iconBox: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    border: "hover:border-rose-500/40",
  },
  warning: {
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20",
    iconBox: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    border: "hover:border-amber-500/40",
  },
  opportunity: {
    badge: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20",
    iconBox: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    border: "hover:border-[var(--adm-accent)]/40",
  },
};

const SmartActionStrip = ({ dashboardData = {}, counters = {} }) => {
  const { t } = useTranslation("features");
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.user.user);
  const canManageVector = isAdminRole(user?.role);

  const { data: vectorRes } = useQuery({
    queryKey: ["admin-vector-status"],
    queryFn: async () => {
      const res = await getVectorStatusApi();
      return res?.data ?? res ?? null;
    },
    enabled: canManageVector,
    staleTime: 60_000,
    retry: 1,
  });

  const vectorStatus = vectorRes?.data ?? vectorRes ?? null;

  const syncMutation = useMutation({
    mutationFn: () => syncEmbeddings("missing"),
    onSuccess: () => {
      showSuccessToast(t("adminSmart.vectorStatus.syncSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-vector-status"] });
    },
    onError: () => {
      showErrorToast(t("adminSmart.vectorStatus.syncError"));
    },
  });

  const suggestions = useMemo(() => {
    const raw = buildAdminSmartSuggestions({
      dashboardData,
      counters,
      vectorStatus: canManageVector ? vectorStatus : null,
      maxItems: 10,
    });
    const permByAction = {
      cancelOrders: "orders:read",
      returnOrders: "orders:read",
      lowStock: "inventory:read",
      abandonedCarts: "vouchers:read",
      pendingTradeIns: "trade_in:read",
      inRepairWarranties: "warranty:read",
      createVoucher: "vouchers:read",
      createArticle: "articles:manage",
      viewForecast: "revenue:view",
    };
    return raw
      .filter((item) => {
        if (item.type === "syncVector") return canManageVector;
        const perm = permByAction[item.id];
        return !perm || hasPermission(user?.role, perm);
      })
      .slice(0, 6);
  }, [dashboardData, counters, vectorStatus, canManageVector, user?.role]);

  return (
    <section className="adm-panel p-4 sm:p-5 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-lg bg-[var(--adm-accent-solid)]/10 text-[var(--adm-accent)] flex items-center justify-center shrink-0">
            <Sparkles className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--adm-text-1)] tracking-tight truncate">
              {t("adminSmart.title")}
            </h2>
            <p className="text-[11px] text-[var(--adm-text-3)] truncate">
              {t("adminSmart.subtitle")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {suggestions.map((item) => {
          const Icon = ACTION_ICON_MAP[item.id] || Sparkles;
          const style = PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.opportunity;
          const title = t(`${item.i18nKey}.title`);
          const desc = t(`${item.i18nKey}.desc`, { count: item.count });
          const cta = t(`${item.i18nKey}.cta`);
          const priorityLabel = t(`adminSmart.priority.${item.priority}`);

          const inner = (
            <div className="flex flex-col h-full justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${style.iconBox}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${style.badge}`}
                    >
                      {priorityLabel}
                    </span>
                    {item.count > 0 && (
                      <span className="text-[10px] font-bold font-mono tabular-nums text-[var(--adm-text-2)]">
                        ×{item.count}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[var(--adm-text-1)] leading-snug">
                    {title}
                  </p>
                  <p className="text-[11px] text-[var(--adm-text-3)] leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end text-[11px] font-semibold text-[var(--adm-accent)] gap-1">
                {item.type === "syncVector" && syncMutation.isPending ? (
                  <>
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    <span>{t("adminSmart.vectorStatus.syncing")}</span>
                  </>
                ) : (
                  <>
                    <span>{cta}</span>
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </>
                )}
              </div>
            </div>
          );

          if (item.type === "syncVector") {
            return (
              <button
                key={item.id}
                type="button"
                disabled={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
                className={`text-left p-3.5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/30 hover:bg-[var(--adm-surface-2)]/70 transition-all cursor-pointer disabled:opacity-60 min-w-0 ${style.border}`}
              >
                {inner}
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              to={item.to}
              className={`block p-3.5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/30 hover:bg-[var(--adm-surface-2)]/70 transition-all min-w-0 ${style.border}`}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default SmartActionStrip;
