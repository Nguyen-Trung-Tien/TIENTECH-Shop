import React from "react";

const Shimmer = ({ className = "" }) => (
  <div
    className={`relative overflow-hidden bg-[var(--adm-surface-2)] rounded-md ${className}`}
  >
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
  </div>
);

const DashboardSkeleton = () => {
  return (
    <div className="space-y-4">
      {/* Primary Asymmetric Grid Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 adm-panel p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--adm-border)]">
            <div className="space-y-1.5">
              <Shimmer className="h-4 w-40" />
              <Shimmer className="h-3 w-28" />
            </div>
            <Shimmer className="h-7 w-28" />
          </div>
          <Shimmer className="h-[280px] w-full rounded-lg" />
        </div>

        <div className="xl:col-span-4 space-y-4">
          <div className="adm-panel divide-y divide-[var(--adm-border)] overflow-hidden">
            <div className="p-3 bg-[var(--adm-surface-2)]/60">
              <Shimmer className="h-3 w-24" />
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Shimmer className="size-7" />
                  <Shimmer className="h-3.5 w-28" />
                </div>
                <Shimmer className="h-4 w-8" />
              </div>
            ))}
          </div>
          <div className="adm-panel p-3.5 space-y-3">
            <Shimmer className="h-3 w-32" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <Shimmer className="h-3.5 flex-1" />
                <Shimmer className="h-4 w-12" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Table Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 adm-panel p-4 space-y-3">
          <Shimmer className="h-4 w-36" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between gap-3 py-1.5">
              <Shimmer className="h-4 w-24" />
              <Shimmer className="h-4 flex-1" />
              <Shimmer className="h-4 w-20" />
              <Shimmer className="h-5 w-16" />
            </div>
          ))}
        </div>
        <div className="xl:col-span-5 adm-panel p-4 space-y-3">
          <Shimmer className="h-4 w-32" />
          <Shimmer className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
};

export default DashboardSkeleton;
