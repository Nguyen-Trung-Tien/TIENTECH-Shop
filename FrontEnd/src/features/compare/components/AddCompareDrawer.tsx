import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog as RadixDialog } from "radix-ui";
import { useTranslation } from "react-i18next";
import { Plus, Search, X } from "lucide-react";
import { searchCompareProductsApi } from "../compareApi";
import type { CompareTrayItem } from "../types";
import { formatCurrency } from "../../../utils/format";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";

interface AddCompareDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  existingIds: number[];
  maxReached: boolean;
  onSelectProduct: (item: CompareTrayItem) => void;
}

const AddCompareDrawer: React.FC<AddCompareDrawerProps> = ({
  isOpen,
  onClose,
  existingIds,
  maxReached,
  onSelectProduct,
}) => {
  const { t } = useTranslation("catalog");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data: results = [], isLoading: loading } = useQuery<CompareTrayItem[]>({
    queryKey: ["compare", "search", debouncedSearchTerm],
    queryFn: async () => {
      try {
        return await searchCompareProductsApi(debouncedSearchTerm);
      } catch {
        return [];
      }
    },
    enabled: isOpen,
    staleTime: 30 * 1000,
    retry: false,
  });

  const existingSet = new Set(existingIds.map((id) => Number(id)));

  return (
    <RadixDialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      {isOpen && (
        <RadixDialog.Portal>
          <RadixDialog.Overlay
            className="fixed inset-0 z-[999] bg-slate-950/60"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[1000] flex justify-end pointer-events-none">
            <RadixDialog.Content
              aria-modal="true"
              aria-label={t("compare.drawer.dialogAria")}
              className="pointer-events-auto w-full max-w-md h-dvh bg-[var(--surface-1)] border-l border-[var(--border-subtle)] shadow-2xl flex flex-col focus:outline-none"
            >
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-dark-border flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              {t("compare.drawer.title")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {maxReached
                ? t("compare.drawer.maxReachedDesc")
                : t("compare.drawer.searchDesc")}
            </p>
          </div>
          <button
            type="button"
            aria-label={t("compare.drawer.closeAria")}
            onClick={onClose}
            className="size-10 rounded-xl bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 dark:border-dark-border">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t("compare.drawer.searchPlaceholder")}
              className="w-full h-11 pl-10 pr-4 rounded-2xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-bg text-sm text-slate-900 dark:text-white outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <UnifiedSpinner size="md" variant="primary" />
              <span className="text-xs text-slate-400">{t("compare.drawer.searching")}</span>
            </div>
          ) : results.length === 0 ? (
            <p className="text-center text-xs text-slate-400 py-12">
              {t("compare.drawer.empty")}
            </p>
          ) : (
            results.map((item) => {
              const alreadyAdded = existingSet.has(item.id);
              const disabled = alreadyAdded || maxReached;
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-bg/50 min-w-0"
                >
                  <img
                    src={item.image || "/images/no-image.png"}
                    alt={item.name}
                    className="size-12 rounded-xl object-contain bg-slate-50 dark:bg-slate-900 p-1 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white break-words [overflow-wrap:anywhere] line-clamp-2">
                      {item.name}
                    </p>
                    <p className="text-xs font-bold text-primary mt-0.5">
                      {formatCurrency(item.price || 0)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onSelectProduct(item);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      alreadyAdded
                        ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 cursor-default"
                        : maxReached
                          ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                          : "bg-primary hover:bg-primary-hover text-white cursor-pointer"
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{alreadyAdded ? t("compare.drawer.selected") : t("compare.drawer.add")}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
            </RadixDialog.Content>
          </div>
        </RadixDialog.Portal>
      )}
    </RadixDialog.Root>
  );
};

export default AddCompareDrawer;
