import React from "react";
import { cn } from "../../utils/cn";
import { badgeVariants } from "./variants";

function Badge({ className, variant, size, dot = false, icon: Icon, children, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {Icon &&
        (React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === "function" || Icon?.$$typeof ? (
          <Icon className="size-3 shrink-0" aria-hidden="true" />
        ) : null)}
      {children}
    </div>
  );
}

export { Badge };
export default Badge;
