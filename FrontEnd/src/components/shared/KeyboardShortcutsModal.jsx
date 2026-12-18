import React, { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "../ui/Modal";

/**
 * Global Keyboard Shortcuts Modal triggered by pressing `?` outside editable inputs.
 */
const KeyboardShortcutsModal = () => {
  const { i18n } = useTranslation("common");
  const isEn = i18n.language === "en";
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
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const shortcuts = [
    {
      keys: ["Ctrl", "K"],
      altKeys: ["⌘", "K"],
      label: isEn ? "Open Quick Command / Search" : "Mở tìm kiếm nhanh / Command Palette",
    },
    {
      keys: ["?"],
      label: isEn ? "Show Keyboard Shortcuts" : "Xem danh sách phím tắt",
    },
    {
      keys: ["Esc"],
      label: isEn ? "Close Modal / Drawer / Palette" : "Đóng hộp thoại / Ngăn kéo / Bảng lệnh",
    },
    {
      keys: ["Ctrl", "P"],
      label: isEn ? "Print Order Invoice" : "In hóa đơn đơn hàng",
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
          <span>{isEn ? "Keyboard Shortcuts" : "Phím tắt hệ thống"}</span>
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
