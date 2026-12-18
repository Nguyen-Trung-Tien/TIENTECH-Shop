import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Popover as RadixPopover } from "radix-ui";
import { Command } from "cmdk";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * Searchable Combobox built on Radix Popover + cmdk.
 */
export const Combobox = ({
  options = [],
  value,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled = false,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedPlaceholder = placeholder ?? t("ui.combobox.placeholder");
  const resolvedSearchPlaceholder = searchPlaceholder ?? t("ui.combobox.searchPlaceholder");
  const resolvedEmptyText = emptyText ?? t("ui.combobox.emptyText");
  const [open, setOpen] = useState(false);
  const selected = options.find((opt) => opt.value === value);

  return (
    <RadixPopover.Root open={open} onOpenChange={setOpen}>
      <RadixPopover.Trigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3.5 text-sm text-[var(--text-primary)] hover:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 disabled:opacity-50 cursor-pointer",
            className
          )}
        >
          <span className={cn("truncate", !selected && "text-[var(--text-muted)]")}>
            {selected ? selected.label : resolvedPlaceholder}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
        </button>
      </RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          align="start"
          sideOffset={4}
          className="z-[1100] w-[var(--radix-popover-trigger-width)] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] shadow-xl overflow-hidden"
        >
          <Command className="w-full">
            <div className="flex items-center border-b border-[var(--border-subtle)] px-3">
              <Search className="size-3.5 shrink-0 text-[var(--text-muted)] mr-2" aria-hidden="true" />
              <Command.Input
                placeholder={resolvedSearchPlaceholder}
                className="flex h-9 w-full bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />
            </div>
            <Command.List className="max-h-56 overflow-y-auto p-1">
              <Command.Empty className="py-4 text-center text-xs text-[var(--text-muted)]">
                {resolvedEmptyText}
              </Command.Empty>
              {options.map((opt) => (
                <Command.Item
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                  }}
                  className="flex items-center justify-between px-2.5 py-2 rounded-[var(--radius-sm)] text-xs font-medium text-[var(--text-primary)] cursor-pointer aria-selected:bg-[var(--surface-2)]"
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.value === value && (
                    <Check className="size-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  )}
                </Command.Item>
              ))}
            </Command.List>
          </Command>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
};

export default Combobox;
