import React, { useId, useState } from "react";
import { cn } from "../../utils/cn";

const POSITION_CLASSES = {
  top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
  bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
  left: "right-full top-1/2 -translate-y-1/2 mr-2",
  right: "left-full top-1/2 -translate-y-1/2 ml-2",
};

/**
 * Lightweight, accessible Tooltip supporting both pointer hover and keyboard focus.
 */
export const Tooltip = ({
  content,
  children,
  side = "top",
  className = "",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (!content || disabled) {
    return children;
  }

  const child = React.isValidElement(children)
    ? React.cloneElement(children, {
        "aria-describedby": open ? tooltipId : children.props?.["aria-describedby"],
      })
    : children;

  return (
    <span
      className="relative inline-flex items-center justify-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {child}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            "pointer-events-none absolute z-50 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold shadow-lg transition-opacity duration-150",
            "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 border border-slate-800 dark:border-slate-200",
            POSITION_CLASSES[side] || POSITION_CLASSES.top,
            className,
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
};

export default Tooltip;
