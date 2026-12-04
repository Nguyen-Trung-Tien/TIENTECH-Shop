import React from "react";

export const Skeleton = ({ className = "" }) => (
  <div
    className={`bg-gray-200 dark:bg-dark-surface animate-shimmer bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 dark:from-dark-surface dark:via-dark-border dark:to-dark-surface bg-[length:2000px_100%] ${className}`}
  />
);

export const ProductCardSkeleton = () => (
  <div className="bg-white dark:bg-dark-surface rounded-[24px] p-4 border border-slate-200/70 dark:border-slate-800/80 shadow-sm h-full flex flex-col gap-4 overflow-hidden relative">
    <div className="relative aspect-square w-full bg-slate-100 dark:bg-slate-800/60 rounded-2xl overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 dark:via-white/10 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
    </div>
    <div className="space-y-3 pt-1 flex-1 flex flex-col justify-between">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-3 w-16 bg-slate-200 dark:bg-slate-700/80 rounded-md" />
        </div>
        <div className="h-4 w-full bg-slate-200 dark:bg-slate-700/80 rounded-md" />
        <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800/80 rounded-md" />
      </div>
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
        <div className="h-5 w-24 bg-blue-500/15 dark:bg-blue-500/20 rounded-md" />
        <div className="size-8 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      </div>
    </div>
  </div>
);

export const CartSkeleton = () => (
  <div className="p-4 space-y-4 max-w-4xl mx-auto">
    {[...Array(3)].map((_, i) => (
      <div
        key={i}
        className="flex items-center p-4 bg-white dark:bg-dark-surface rounded-2xl border border-surface-100 dark:border-dark-border shadow-soft animate-pulse transition-colors"
      >
        <div className="w-[80px] h-[80px] min-w-[80px] bg-surface-100 dark:bg-dark-border rounded-xl overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
        </div>
        <div className="ml-5 flex-1 space-y-3 min-w-0">
          <div className="h-4 bg-surface-100 dark:bg-dark-border rounded-full w-[70%] max-w-[240px]" />
          <div className="h-3 bg-surface-50 dark:bg-slate-800 rounded-full w-[40%] max-w-[120px]" />
          <div className="flex items-center gap-2 mt-2">
            <div className="size-6 bg-surface-50 dark:bg-slate-800 rounded-md" />
            <div className="w-8 h-4 bg-surface-50 dark:bg-slate-800 rounded-md" />
            <div className="size-6 bg-surface-50 dark:bg-slate-800 rounded-md" />
          </div>
        </div>
        <div className="size-10 min-w-[40px] bg-surface-50 dark:bg-slate-800 rounded-full flex items-center justify-center">
          <div className="size-4 bg-surface-200 dark:bg-slate-700 rounded-sm" />
        </div>
      </div>
    ))}
  </div>
);

export const AdminTableSkeleton = ({ rows = 5, cols = 5 }) => (
  <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-surface shadow-soft">
    <div className="border-b border-slate-100 dark:border-dark-border bg-slate-50/50 dark:bg-dark-bg/40 p-4">
      <div className="h-8 w-48 animate-pulse rounded-xl bg-slate-200 dark:bg-dark-card" />
    </div>
    <div className="p-0 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-slate-100 dark:border-dark-border bg-slate-50/30 dark:bg-dark-bg/20">
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="p-4 text-left">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-dark-card" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="border-b border-slate-50 dark:border-dark-border/50 last:border-0">
              {Array.from({ length: cols }).map((_, j) => (
                <td key={j} className="p-4">
                  <div
                    className="h-4 animate-pulse rounded bg-slate-100 dark:bg-dark-card"
                    style={{ width: `${70 + (j % 3) * 10}%` }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

export const AdminStatSkeleton = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="p-4 rounded-2xl bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="size-10 rounded-2xl bg-slate-100 dark:bg-dark-bg animate-pulse" />
          <div className="h-4 w-12 rounded-full bg-slate-100 dark:bg-dark-bg animate-pulse" />
        </div>
        <div className="space-y-1.5 pt-1">
          <div className="h-3 w-20 rounded bg-slate-100 dark:bg-dark-bg animate-pulse" />
          <div className="h-6 w-28 rounded-lg bg-slate-200 dark:bg-dark-card animate-pulse" />
        </div>
      </div>
    ))}
  </div>
);

export const AdminCardSkeleton = ({ height = "h-72" }) => (
  <div
    className={`w-full ${height} rounded-2xl sm:rounded-3xl bg-white dark:bg-dark-surface border border-slate-100 dark:border-dark-border p-6 shadow-xs flex flex-col justify-between`}
  >
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <div className="h-4 w-36 rounded bg-slate-200 dark:bg-dark-card animate-pulse" />
        <div className="h-3 w-24 rounded bg-slate-100 dark:bg-dark-bg animate-pulse" />
      </div>
      <div className="h-8 w-24 rounded-xl bg-slate-100 dark:bg-dark-bg animate-pulse" />
    </div>
    <div className="h-32 w-full rounded-2xl bg-slate-50 dark:bg-dark-bg/60 animate-pulse" />
  </div>
);

export const OrderCardSkeleton = ({ count = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-dark-border">
          <div className="flex items-center gap-3">
            <div className="h-5 w-28 rounded-lg bg-slate-200 dark:bg-dark-card animate-pulse" />
            <div className="h-4 w-24 rounded-md bg-slate-100 dark:bg-dark-bg animate-pulse" />
          </div>
          <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-dark-card animate-pulse" />
        </div>
        <div className="flex items-center gap-4">
          <div className="size-16 shrink-0 rounded-xl bg-slate-100 dark:bg-dark-bg animate-pulse" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="h-4 w-3/4 max-w-xs rounded bg-slate-200 dark:bg-dark-card animate-pulse" />
            <div className="h-3 w-1/2 max-w-[160px] rounded bg-slate-100 dark:bg-dark-bg animate-pulse" />
          </div>
          <div className="h-5 w-24 rounded bg-slate-200 dark:bg-dark-card animate-pulse shrink-0" />
        </div>
      </div>
    ))}
  </div>
);

export const NotificationListSkeleton = ({ count = 5 }) => (
  <div className="divide-y divide-slate-100 dark:divide-dark-border">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="p-5 flex items-start gap-4">
        <div className="size-11 shrink-0 rounded-2xl bg-slate-100 dark:bg-dark-bg animate-pulse" />
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-48 max-w-full rounded bg-slate-200 dark:bg-dark-card animate-pulse" />
            <div className="h-3 w-16 rounded bg-slate-100 dark:bg-dark-bg animate-pulse shrink-0" />
          </div>
          <div className="h-3 w-full max-w-md rounded bg-slate-100 dark:bg-dark-bg animate-pulse" />
        </div>
      </div>
    ))}
  </div>
);

export default Skeleton;
