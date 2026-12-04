import * as React from "react";

export interface DataTableColumn<T = Record<string, unknown>> {
  key?: string;
  accessor?: string;
  header: React.ReactNode;
  className?: string;
  headerClassName?: string;
  cellClassName?: string;
  render?: (row: T, rowIndex: number) => React.ReactNode;
  cell?: (row: T, rowIndex: number) => React.ReactNode;
}

export interface DataTableProps<T = Record<string, unknown>> {
  columns: DataTableColumn<T>[];
  data?: T[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  toolbarExtra?: React.ReactNode;
  renderActions?: (row: T, rowIndex: number) => React.ReactNode;
  actionsHeader?: React.ReactNode;
  emptyTitle?: React.ReactNode;
  emptyDescription?: React.ReactNode;
  emptyIcon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  onRowClick?: (row: T) => void;
  rowClassName?: string | ((row: T, rowIndex: number) => string);
  className?: string;
  ariaLabel?: string;
}

export function DataTable<T = Record<string, unknown>>(
  props: DataTableProps<T>,
): React.ReactElement;

export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: React.ReactNode;
  message?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: string;
  loading?: boolean;
  children?: React.ReactNode;
}>;

export const FormModal: React.FC<{
  isOpen?: boolean;
  show?: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  formId?: string;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  isSubmitting?: boolean;
  submitLabel?: string;
  submittingLabel?: string;
  cancelLabel?: string;
  submitVariant?: string;
  size?: string;
  children?: React.ReactNode;
  footerExtra?: React.ReactNode;
  className?: string;
}>;

export const PageHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  backTo?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}>;

export const RoleGate: React.FC<{
  allowedRoles?: string[];
  user?: { role?: string } | null;
  fallback?: React.ReactNode;
  children?: React.ReactNode;
}>;

export const CurrencyDisplay: React.FC<{
  amount: number | string | null | undefined;
  className?: string;
}>;

export const LanguageSwitcher: React.FC<{
  className?: string;
  compact?: boolean;
}>;

export { EmptyState, ErrorState } from "../ui/index";
