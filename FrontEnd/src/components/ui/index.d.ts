import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "brand" | "secondary" | "outline" | "ghost" | "danger" | "destructive" | "success" | "warning" | "link";
  size?: "xs" | "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  loadingText?: string;
  asChild?: boolean;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps>;

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
  error?: string;
  label?: string;
  required?: boolean;
  icon?: React.ComponentType<{ className?: string; size?: number }> | React.ReactNode;
}

export const Input: React.FC<InputProps>;

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  containerClassName?: string;
  error?: string;
  label?: string;
  required?: boolean;
  options?: SelectOption[];
  placeholder?: string;
}

export const Select: React.FC<SelectProps>;

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  containerClassName?: string;
  error?: string;
  label?: string;
  required?: boolean;
}

export const Textarea: React.FC<TextareaProps>;

export interface PageShellProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  maxWidthClass?: string;
  className?: string;
}

export const PageShell: React.FC<PageShellProps>;

export interface EmptyStateProps {
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
  secondaryActionText?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps>;
export const ErrorState: React.FC<EmptyStateProps>;

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  side?: "left" | "right";
  size?: "sm" | "md" | "lg" | "xl";
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  className?: string;
}

export const Drawer: React.FC<DrawerProps>;
export const Skeleton: React.FC<{ className?: string; rounded?: string }>;
export const SkeletonText: React.FC<{ lines?: number; className?: string }>;
export const SkeletonTableRows: React.FC<{ rows?: number; cols?: number }>;
export const Alert: React.FC<Record<string, unknown>>;
export const Dialog: React.FC<Record<string, unknown>>;
