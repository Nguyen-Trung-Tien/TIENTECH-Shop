import React, { useState, useRef, useEffect } from "react";
import { cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "../../utils/cn";
import Loader from "../Loading/UnifiedSpinner";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-[var(--radius-md)] text-xs font-semibold transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[var(--surface-0)] disabled:pointer-events-none disabled:opacity-50 gap-2 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] border border-transparent",
        primary: "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] border border-transparent",
        brand: "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] border border-transparent",
        destructive: "bg-[var(--semantic-danger)] text-white hover:opacity-90 border border-transparent",
        danger: "bg-[var(--semantic-danger)] text-white hover:opacity-90 border border-transparent",
        success: "bg-[var(--semantic-success)] text-white hover:opacity-90 border border-transparent",
        warning: "bg-[var(--semantic-warning)] text-white hover:opacity-90 border border-transparent",
        outline: "border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-[var(--text-primary)]",
        secondary: "border border-[var(--border-subtle)] bg-[var(--surface-2)] text-[var(--text-primary)] hover:bg-[var(--surface-3)]",
        ghost: "hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent",
        link: "text-[var(--accent-primary)] underline-offset-4 hover:underline",
        glass: "border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-[var(--text-primary)]",
      },
      size: {
        xs: "h-7 px-2.5 text-[11px] rounded-[var(--radius-sm)]",
        sm: "h-8 px-3 text-xs rounded-[var(--radius-sm)]",
        default: "h-9 px-4 text-xs rounded-[var(--radius-md)]",
        md: "h-9 px-4 text-xs rounded-[var(--radius-md)]",
        lg: "h-10 px-5 text-xs font-bold uppercase tracking-wider rounded-[var(--radius-md)]",
        xl: "h-11 px-6 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-[var(--radius-md)]",
        icon: "size-9 rounded-[var(--radius-md)] flex items-center justify-center p-0 shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = ({
  className = "",
  variant = "default",
  size = "default",
  loading = false,
  loadingText = "",
  asChild = false,
  type = "button",
  ref = undefined,
  children = null,
  icon: Icon = undefined,
  onClick = undefined,
  disabled = false,
  ...props
}) => {
  const [internalLoading, setInternalLoading] = useState(false);
  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const isLoading = Boolean(loading || internalLoading);

  const handleClick = (e) => {
    if (isLoading || disabled || inFlightRef.current) {
      e?.preventDefault?.();
      return;
    }
    if (!onClick) return;

    const result = onClick(e);
    if (result && typeof result.then === "function") {
      inFlightRef.current = true;
      setInternalLoading(true);
      Promise.resolve(result).finally(() => {
        inFlightRef.current = false;
        if (isMountedRef.current) {
          setInternalLoading(false);
        }
      });
    }
  };

  const iconSizeClass =
    size === "xs" || size === "sm"
      ? "size-3.5"
      : size === "xl" || size === "icon"
        ? "size-5"
        : "size-4";

  const renderIcon = () => {
    if (isLoading || !Icon) return null;
    if (React.isValidElement(Icon)) {
      const existingClass = Icon.props?.className || "";
      const hasExplicitSize =
        Boolean(Icon.props?.size) ||
        /\b(size-|w-|h-)/.test(existingClass);
      return React.cloneElement(Icon, {
        className: cn(
          !hasExplicitSize && iconSizeClass,
          "shrink-0",
          existingClass,
        ),
        "aria-hidden": Icon.props?.["aria-hidden"] ?? true,
      });
    }
    return (
      <Icon
        className={cn(iconSizeClass, "shrink-0")}
        strokeWidth={1.75}
        aria-hidden="true"
      />
    );
  };

  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : type}
      aria-busy={isLoading || undefined}
      className={cn(buttonVariants({ variant, size, className }), isLoading && "opacity-75 pointer-events-none")}
      ref={ref}
      disabled={isLoading || disabled}
      onClick={onClick ? handleClick : undefined}
      {...props}
    >
      {isLoading && (
        <Loader
          size={size === "sm" || size === "xs" ? "xs" : "sm"}
          variant={
            ["primary", "default", "brand", "destructive", "danger", "success", "warning"].includes(variant || "default")
              ? "white"
              : "primary"
          }
        />
      )}
      {renderIcon()}
      {isLoading && loadingText ? loadingText : children}
    </Comp>
  );
};

Button.displayName = "Button";

/**
 * Fixed-size IconButton to guarantee 0px CLS during loading/hover states.
 */
const IconButton = ({ size = "icon", className = "", "aria-label": ariaLabel, ...props }) => (
  <Button
    size={size}
    aria-label={ariaLabel}
    className={cn("size-9 p-0 shrink-0", className)}
    {...props}
  />
);
IconButton.displayName = "IconButton";

export { Button, IconButton, buttonVariants };
export default Button;
