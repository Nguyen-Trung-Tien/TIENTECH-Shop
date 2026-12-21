import React, { useState, useRef, useEffect } from "react";
import { Slot } from "radix-ui";
import { cn } from "../../utils/cn";
import Loader from "../Loading/UnifiedSpinner";
import { buttonVariants } from "./variants";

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

export { Button, IconButton };
export default Button;
