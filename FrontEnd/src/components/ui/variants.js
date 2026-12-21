import { cva } from "class-variance-authority";

export const buttonVariants = cva(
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
  },
);

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border font-semibold tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-white shadow hover:bg-primary-hover",
        primary:
          "border-transparent bg-primary text-white shadow hover:bg-primary-hover",
        secondary:
          "border-transparent bg-surface-100 dark:bg-dark-card text-[var(--text-main)] hover:bg-surface-200",
        neutral:
          "border-slate-200 dark:border-dark-border bg-slate-100 dark:bg-dark-card text-slate-600 dark:text-slate-300",
        info:
          "border-blue-200/70 dark:border-blue-800/60 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400",
        destructive:
          "border-transparent bg-danger text-white shadow hover:bg-red-600",
        danger:
          "border-transparent bg-danger text-white shadow hover:bg-red-600",
        outline: "text-[var(--text-main)] border-[var(--border-color)]",
        success: "border-transparent bg-success text-white shadow",
        warning: "border-transparent bg-warning text-white shadow",
      },
      size: {
        sm: "px-2 py-0.5 text-[10px]",
        md: "px-2.5 py-0.5 text-xs",
        lg: "px-3 py-1 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);
