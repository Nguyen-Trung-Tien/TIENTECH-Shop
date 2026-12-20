import React from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MonitorSmartphone, ShieldCheck, LogOut, Loader2, Trash2 } from "lucide-react";
import {
  getSessionsApi,
  revokeSessionApi,
  revokeOtherSessionsApi,
} from "../../../api/userApi";
import { formatDateTime } from "../../../utils/format";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const ActiveSessionsTab = () => {
  const { t } = useTranslation("features");
  const queryClient = useQueryClient();

  const { data: sessions = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["user-active-sessions"],
    queryFn: async () => {
      const res = await getSessionsApi();
      const payload = res?.data?.data ?? res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.sessions)) return payload.sessions;
      return [];
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (sessionId) => revokeSessionApi(sessionId),
    onSuccess: () => {
      showSuccessToast(t("customerHub.sessions.revokeSuccess"));
      queryClient.invalidateQueries({ queryKey: ["user-active-sessions"] });
    },
    onError: () => showErrorToast(t("customerHub.sessions.revokeError")),
  });

  const revokeOthersMutation = useMutation({
    mutationFn: () => revokeOtherSessionsApi(),
    onSuccess: () => {
      showSuccessToast(t("customerHub.sessions.revokeOthersSuccess"));
      queryClient.invalidateQueries({ queryKey: ["user-active-sessions"] });
    },
    onError: () => showErrorToast(t("customerHub.sessions.revokeError")),
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/60 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {t("customerHub.sessions.revokeError")}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="h-9 px-4 rounded-lg border border-slate-200 dark:border-dark-border text-xs font-semibold cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const otherSessionsCount = sessions.filter((s) => !s?.isCurrent).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-dark-bg/50 border border-slate-200/70 dark:border-dark-border">
        <div className="flex items-start gap-3 min-w-0">
          <span className="size-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t("customerHub.sessions.title")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("customerHub.sessions.subtitle")}
            </p>
          </div>
        </div>
        {otherSessionsCount > 0 && (
          <button
            type="button"
            disabled={revokeOthersMutation.isPending}
            onClick={() => revokeOthersMutation.mutate()}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold disabled:opacity-60 shrink-0 cursor-pointer"
          >
            {revokeOthersMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-3.5" aria-hidden="true" />
            )}
            <span>{t("customerHub.sessions.revokeOthers")}</span>
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-dark-border text-center text-sm text-slate-500 dark:text-slate-400">
          {t("customerHub.sessions.empty")}
        </div>
      ) : (
        <div className="space-y-2.5">
          {sessions.map((session) => {
            const id = session.id || session.sessionId;
            const isCurrent = Boolean(session.isCurrent);
            return (
              <div
                key={id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="size-9 rounded-lg bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <MonitorSmartphone className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {session.deviceName || session.userAgent || "Unknown device"}
                      </p>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          {t("customerHub.sessions.current")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {session.ipAddress ? `${t("customerHub.sessions.ipLabel")}: ${session.ipAddress}` : ""}
                      {session.lastActiveAt || session.updatedAt
                        ? `${session.ipAddress ? " · " : ""}${t("customerHub.sessions.lastActive")}: ${formatDateTime(session.lastActiveAt || session.updatedAt)}`
                        : ""}
                    </p>
                  </div>
                </div>

                {!isCurrent && (
                  <button
                    type="button"
                    disabled={revokeMutation.isPending}
                    onClick={() => revokeMutation.mutate(id)}
                    className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold disabled:opacity-60 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    <span>{t("customerHub.sessions.revoke")}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActiveSessionsTab;
