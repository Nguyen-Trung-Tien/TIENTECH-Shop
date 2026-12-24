import React, { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "../ui/Modal";

/**
 * Global Keyboard Shortcuts Modal triggered by pressing `?` outside editable inputs.
 */
const KeyboardShortcutsModal = () => {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const handleOpen = () => setOpen(true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("tientech:open_shortcuts", handleOpen);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("tientech:open_shortcuts", handleOpen);
    };
  }, []);

  const shortcuts = [
    {
      keys: ["Ctrl", "K"],
      altKeys: ["⌘", "K"],
      label: t("shortcuts.openSearch"),
    },
    {
      keys: ["?"],
      label: t("shortcuts.showShortcuts"),
    },
    {
      keys: ["Esc"],
      label: t("shortcuts.closeModal"),
    },
    {
      keys: ["Ctrl", "P"],
      label: t("shortcuts.printInvoice"),
    },
    {
      keys: ["G", "H"],
      label: t("shortcuts.goHome"),
    },
    {
      keys: ["G", "D"],
      label: t("shortcuts.goAdminDashboard"),
    },
    {
      keys: ["G", "O"],
      label: t("shortcuts.goOrders"),
    },
    {
      keys: ["G", "P"],
      label: t("shortcuts.goProducts"),
    },
    {
      keys: ["G", "W"],
      label: t("shortcuts.goWarranty"),
    },
    {
      keys: ["G", "C"],
      label: t("shortcuts.goCartOrContacts"),
    },
    {
      keys: ["G", "F"],
      label: t("shortcuts.goFlashSaleOrChat"),
    },
    {
      keys: ["G", "S"],
      label: t("shortcuts.goSupportOrSettings"),
    },
    {
      keys: ["G", "V"],
      label: t("shortcuts.goVouchers"),
    },
  ];

  return (
    <Modal
      isOpen={open}
      onClose={() => setOpen(false)}
      size="sm"
      title={
        <span className="inline-flex items-center gap-2">
          <Keyboard className="size-4 text-primary" aria-hidden="true" />
          <span>{t("shortcuts.title")}</span>
        </span>
      }
    >
      <div className="divide-y divide-[var(--border-subtle)]">
        {shortcuts.map((item, idx) => (
          <div
            key={idx}
            className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
          >
            <span className="text-[var(--text-secondary)] font-medium min-w-0">
              {item.label}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {item.keys.map((k, i) => (
                <React.Fragment key={k}>
                  {i > 0 && <span className="text-[var(--text-muted)] text-xs">+</span>}
                  <kbd className="kbd-badge font-mono tabular-nums">{k}</kbd>
                </React.Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
};

export default KeyboardShortcutsModal;
