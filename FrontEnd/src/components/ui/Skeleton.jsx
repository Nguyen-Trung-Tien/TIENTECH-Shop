import React from "react";
import clsx from "clsx";

export const Skeleton = ({ className = "", rounded = "rounded-xl" }) => (
  <div
    aria-hidden="true"
    className={clsx(
      "animate-pulse bg-slate-200/80 dark:bg-slate-800/70",
      rounded,
      className,
    )}
  />
);

export const SkeletonText = ({ lines = 3, className = "" }) => (
  <div className={clsx("space-y-2.5", className)} aria-hidden="true">
    {Array.from({ length: lines }).map((_, idx) => (
      <Skeleton
        key={idx}
        className={clsx("h-3.5", idx === lines - 1 ? "w-2/3" : "w-full")}
        rounded="rounded-md"
      />
    ))}
  </div>
);

export const SkeletonTableRows = ({ rows = 5, cols = 4 }) => (
  <div className="space-y-3" aria-hidden="true">
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div key={rIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((__, cIdx) => (
          <Skeleton key={cIdx} className="h-4 w-full" rounded="rounded-md" />
        ))}
      </div>
    ))}
  </div>
);

export default Skeleton;
