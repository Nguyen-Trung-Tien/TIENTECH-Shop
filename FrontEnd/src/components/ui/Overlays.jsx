import React from "react";
import { useTranslation } from "react-i18next";
import {
  Popover as RadixPopover,
  DropdownMenu as RadixDropdown,
  HoverCard as RadixHoverCard,
  AlertDialog as RadixAlertDialog,
} from "radix-ui";
import { AlertTriangle, Info, Trash2 } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../../utils/cn";

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverContent = ({ className = "", align = "center", sideOffset = 6, ...props }) => (
  <RadixPopover.Portal>
    <RadixPopover.Content
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-[1050] w-72 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 text-[var(--text-primary)] shadow-xl outline-none",
        className
      )}
      {...props}
    />
  </RadixPopover.Portal>
);

export const DropdownMenu = RadixDropdown.Root;
export const DropdownMenuTrigger = RadixDropdown.Trigger;
export const DropdownMenuContent = ({ className = "", sideOffset = 6, ...props }) => (
  <RadixDropdown.Portal>
    <RadixDropdown.Content
      sideOffset={sideOffset}
      className={cn(
        "z-[1050] min-w-[180px] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-1 text-[var(--text-primary)] shadow-xl outline-none",
        className
      )}
      {...props}
    />
  </RadixDropdown.Portal>
);
export const DropdownMenuItem = ({ className = "", inset, ...props }) => (
  <RadixDropdown.Item
    className={cn(
      "relative flex cursor-pointer select-none items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium outline-none transition-colors focus:bg-[var(--surface-2)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      inset && "pl-8",
      className
    )}
    {...props}
  />
);
export const DropdownMenuSeparator = ({ className = "", ...props }) => (
  <RadixDropdown.Separator className={cn("-mx-1 my-1 h-px bg-[var(--border-subtle)]", className)} {...props} />
);

export const HoverCard = RadixHoverCard.Root;
export const HoverCardTrigger = RadixHoverCard.Trigger;
export const HoverCardContent = ({ className = "", sideOffset = 6, ...props }) => (
  <RadixHoverCard.Portal>
    <RadixHoverCard.Content
      sideOffset={sideOffset}
      className={cn(
        "z-[1050] w-72 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3.5 text-[var(--text-primary)] shadow-xl outline-none",
        className
      )}
      {...props}
    />
  </RadixHoverCard.Portal>
);

/**
 * Accessible ConfirmDialog powered by Radix AlertDialog (Danger / Warning / Info).
 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  cancelText,
  variant = "info",
  loading = false,
  onConfirm,
}) => {
  const { t } = useTranslation("common");
  const resolvedTitle = title ?? t("ui.modal.confirmActionTitle");
  const resolvedConfirmText = confirmText ?? t("ui.modal.confirmText");
  const resolvedCancelText = cancelText ?? t("ui.modal.cancelShortText");
  const Icon = variant === "danger" ? Trash2 : variant === "warning" ? AlertTriangle : Info;
  const iconStyle =
    variant === "danger"
      ? "bg-rose-50 dark:bg-rose-950/40 text-[var(--semantic-danger)] border-rose-200 dark:border-rose-900/50"
      : variant === "warning"
        ? "bg-amber-50 dark:bg-amber-950/40 text-[var(--semantic-warning)] border-amber-200 dark:border-amber-900/50"
        : "bg-blue-50 dark:bg-blue-950/40 text-[var(--accent-primary)] border-blue-200 dark:border-blue-900/50";

  return (
    <RadixAlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixAlertDialog.Portal>
        <RadixAlertDialog.Overlay className="fixed inset-0 z-[1000] bg-slate-950/60" />
        <RadixAlertDialog.Content className="fixed left-1/2 top-1/2 z-[1001] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-5 shadow-2xl outline-none">
          <div className="flex flex-col items-center text-center">
            <div className={cn("size-12 rounded-[var(--radius-md)] border flex items-center justify-center mb-3", iconStyle)}>
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <RadixAlertDialog.Title className="text-base font-bold text-[var(--text-primary)]">
              {resolvedTitle}
            </RadixAlertDialog.Title>
            {description && (
              <RadixAlertDialog.Description className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                {description}
              </RadixAlertDialog.Description>
            )}
            <div className="mt-5 flex w-full gap-2.5">
              <RadixAlertDialog.Cancel asChild>
                <Button variant="outline" className="flex-1" disabled={loading}>
                  {resolvedCancelText}
                </Button>
              </RadixAlertDialog.Cancel>
              <Button
                variant={variant === "danger" ? "destructive" : variant === "warning" ? "warning" : "primary"}
                className="flex-1"
                loading={loading}
                onClick={onConfirm}
              >
                {resolvedConfirmText}
              </Button>
            </div>
          </div>
        </RadixAlertDialog.Content>
      </RadixAlertDialog.Portal>
    </RadixAlertDialog.Root>
  );
};
