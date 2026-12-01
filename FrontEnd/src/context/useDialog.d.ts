export interface DialogConfirmOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "primary" | "danger" | "warning";
  onConfirm?: () => void | Promise<void>;
}

export interface DialogContextValue {
  confirm: (options: DialogConfirmOptions) => Promise<boolean>;
  alert: (options: Omit<DialogConfirmOptions, "cancelText" | "onConfirm">) => Promise<void>;
}

export function useDialog(): DialogContextValue;
