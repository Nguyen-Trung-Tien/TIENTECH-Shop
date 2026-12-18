import React from "react";
import { Tooltip as RadixTooltip } from "radix-ui";
import { cn } from "../../utils/cn";

/**
 * Accessible Tooltip powered by Radix UI Tooltip.
 * Wraps with Provider locally so it works in portals/modals without requiring a global root provider.
 */
export const Tooltip = ({
  content,
  children,
  side = "top",
  className = "",
  disabled = false,
}) => {
  if (!content || disabled) {
    return children;
  }

  return (
    <RadixTooltip.Provider delayDuration={180}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            sideOffset={6}
            className={cn(
              "z-[1100] rounded-[var(--radius-sm)] px-2.5 py-1 text-[11px] font-semibold shadow-md",
              "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 border border-slate-800 dark:border-slate-200",
              className
            )}
          >
            {content}
            <RadixTooltip.Arrow className="fill-slate-900 dark:fill-slate-100" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
};

export default Tooltip;
