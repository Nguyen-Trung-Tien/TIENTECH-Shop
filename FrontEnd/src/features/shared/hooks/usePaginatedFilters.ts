import { useState, useEffect, useCallback } from "react";

export interface UsePaginatedFiltersOptions<T extends Record<string, unknown>> {
  initialFilters: T;
  initialPage?: number;
  initialSearch?: string;
  debounceMs?: number;
}

/**
 * Unified pagination, filter, and debounced search state for list/table pages.
 * Automatically resets page to 1 whenever search or filters change.
 */
export function usePaginatedFilters<T extends Record<string, unknown>>({
  initialFilters,
  initialPage = 1,
  initialSearch = "",
  debounceMs = 300,
}: UsePaginatedFiltersOptions<T>) {
  const [filters, setFiltersState] = useState<T>(initialFilters);
  const [page, setPage] = useState<number>(initialPage);
  const [searchInput, setSearchInputState] = useState<string>(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialSearch);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [searchInput, debounceMs]);

  const setSearchInput = useCallback((value: string) => {
    setSearchInputState(value);
    setPage(1);
  }, []);

  const setFilter = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setFiltersState((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const setFilters = useCallback((updater: Partial<T> | ((prev: T) => T)) => {
    setFiltersState((prev) =>
      typeof updater === "function" ? updater(prev) : { ...prev, ...updater }
    );
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(initialFilters);
    setSearchInputState(initialSearch);
    setDebouncedSearch(initialSearch);
    setPage(1);
  }, [initialFilters, initialSearch]);

  return {
    filters,
    page,
    setPage,
    searchInput,
    setSearchInput,
    debouncedSearch,
    setFilter,
    setFilters,
    resetFilters,
  };
}
