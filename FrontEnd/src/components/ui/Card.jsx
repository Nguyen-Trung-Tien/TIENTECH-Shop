import React from "react";
import { cn } from "../../utils/cn";

const CARD_VARIANTS = {
  default:
    "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)]",
  technical:
    "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] transition-colors duration-150",
  glass:
    "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)]",
  bento:
    "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] p-4 sm:p-5",
};

const TechnicalCell = ({ className, interactive = false, ref, ...props }) => (
  <div
    ref={ref}
    className={cn(
      "rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)]",
      interactive && "hover:border-[var(--border-strong)] transition-colors duration-150",
      className
    )}
    {...props}
  />
);
TechnicalCell.displayName = "TechnicalCell";

const Card = ({ className, variant = "default", ref, ...props }) => (
  <div
    ref={ref}
    className={cn(CARD_VARIANTS[variant] || CARD_VARIANTS.default, className)}
    {...props}
  />
);
Card.displayName = "Card";

const CardHeader = ({ className, ref, ...props }) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5 p-6", className)}
    {...props}
  />
);
CardHeader.displayName = "CardHeader";

const CardTitle = ({ className, ref, ...props }) => (
  <h3
    ref={ref}
    className={cn("font-semibold leading-none tracking-tight text-lg", className)}
    {...props}
  />
);
CardTitle.displayName = "CardTitle";

const CardDescription = ({ className, ref, ...props }) => (
  <p
    ref={ref}
    className={cn("text-sm text-[var(--text-muted)]", className)}
    {...props}
  />
);
CardDescription.displayName = "CardDescription";

const CardContent = ({ className, ref, ...props }) => (
  <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />
);
CardContent.displayName = "CardContent";

const CardFooter = ({ className, ref, ...props }) => (
  <div
    ref={ref}
    className={cn("flex items-center p-6 pt-0", className)}
    {...props}
  />
);
CardFooter.displayName = "CardFooter";

export { Card, TechnicalCell, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
export default Card;
