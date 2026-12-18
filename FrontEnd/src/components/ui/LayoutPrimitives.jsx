import React from "react";
import { Link } from "react-router-dom";
import {
  ScrollArea as RadixScrollArea,
  Separator as RadixSeparator,
  AspectRatio as RadixAspectRatio,
} from "radix-ui";
import { ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * Auto-collapsing Breadcrumb when items exceed 3 on compact screens.
 */
export const Breadcrumb = ({ items = [], className = "" }) => {
  if (!items.length) return null;
  const shouldCollapse = items.length > 3;
  const displayItems = shouldCollapse
    ? [items[0], { label: "...", collapsed: true }, ...items.slice(-2)]
    : items;

  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center gap-1.5 text-xs text-[var(--text-muted)] min-w-0 overflow-hidden", className)}>
      {displayItems.map((item, idx) => {
        const isLast = idx === displayItems.length - 1;
        return (
          <React.Fragment key={idx}>
            {idx > 0 && <ChevronRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />}
            {item.collapsed ? (
              <span className="px-1 select-none">...</span>
            ) : isLast || !item.to ? (
              <span className={cn("truncate", isLast && "font-semibold text-[var(--text-primary)]")}>
                {item.label}
              </span>
            ) : (
              <Link to={item.to} className="truncate hover:text-[var(--text-primary)] transition-colors">
                {item.label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
};

export const ScrollArea = ({ className = "", children, ...props }) => (
  <RadixScrollArea.Root className={cn("relative overflow-hidden", className)} {...props}>
    <RadixScrollArea.Viewport className="h-full w-full rounded-[inherit]">
      {children}
    </RadixScrollArea.Viewport>
    <RadixScrollArea.Scrollbar
      orientation="vertical"
      className="flex touch-none select-none transition-colors w-2 p-0.5"
    >
      <RadixScrollArea.Thumb className="relative flex-1 rounded-full bg-[var(--border-strong)]" />
    </RadixScrollArea.Scrollbar>
    <RadixScrollArea.Corner />
  </RadixScrollArea.Root>
);

export const Separator = ({ orientation = "horizontal", className = "", ...props }) => (
  <RadixSeparator.Root
    decorative
    orientation={orientation}
    className={cn(
      "shrink-0 bg-[var(--border-subtle)]",
      orientation === "horizontal" ? "h-px w-full" : "h-full w-px",
      className
    )}
    {...props}
  />
);

export const AspectRatio = ({ ratio = 1, className = "", children, ...props }) => (
  <RadixAspectRatio.Root ratio={ratio} className={cn("overflow-hidden", className)} {...props}>
    {children}
  </RadixAspectRatio.Root>
);
