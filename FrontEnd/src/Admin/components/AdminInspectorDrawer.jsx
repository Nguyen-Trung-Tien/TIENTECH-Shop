import React from "react";
import { Drawer } from "../../components/ui";

/**
 * Standardized Right Inspector Drawer for the Obsidian Command Admin Console.
 * Used for quick view / edit / audit / status transitions without losing table context.
 */
const AdminInspectorDrawer = ({
  isOpen,
  onClose,
  title,
  subtitle,
  badge,
  size = "lg",
  footer,
  children,
  className = "",
}) => {
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      side="right"
      size={size}
      title={
        title ? (
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span className="truncate font-semibold tracking-tight text-[var(--adm-text-1)]">
              {title}
            </span>
            {badge}
          </div>
        ) : undefined
      }
      subtitle={subtitle}
      footer={footer}
      className={`bg-[var(--adm-surface-1)] border-[var(--adm-border)] ${className}`}
    >
      <div className="min-w-0 space-y-4 text-[var(--adm-text-1)]">
        {children}
      </div>
    </Drawer>
  );
};

export default AdminInspectorDrawer;
