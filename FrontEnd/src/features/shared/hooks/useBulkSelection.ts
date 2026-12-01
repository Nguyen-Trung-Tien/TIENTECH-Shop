import { useState, useCallback, useMemo } from "react";

/**
 * Reusable multi-row selection state for Admin tables and bulk actions.
 */
export function useBulkSelection<T extends string | number = number>() {
  const [selectedIds, setSelectedIds] = useState<T[]>([]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const isSelected = useCallback((id: T) => selectedSet.has(id), [selectedSet]);

  const toggle = useCallback((id: T) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const toggleAll = useCallback((allSelectableIds: T[]) => {
    setSelectedIds((prev) => {
      if (
        allSelectableIds.length > 0 &&
        allSelectableIds.every((id) => prev.includes(id))
      ) {
        return [];
      }
      return [...allSelectableIds];
    });
  }, []);

  const clear = useCallback(() => setSelectedIds([]), []);

  return {
    selectedIds,
    setSelectedIds,
    selectedCount: selectedIds.length,
    isSelected,
    toggle,
    toggleAll,
    clear,
  };
}
