import { ChevronLeft as FiChevronLeft, ChevronRight as FiChevronRight, ChevronsLeft as FiChevronsLeft, ChevronsRight as FiChevronsRight } from "lucide-react";

const AppPagination = ({
  page = 1,
  totalPages = 1,
  onPageChange,
  pageNeighbours = 2,
  loading = false,
  className = "flex items-center justify-center gap-2 mt-8",
}) => {
  const safeTotalPages = Math.max(0, Number(totalPages) || 0);
  const currentPage = Math.min(
    Math.max(1, Number(page) || 1),
    Math.max(1, safeTotalPages),
  );
  if (safeTotalPages <= 1) return null;

  const startPage = Math.max(1, currentPage - pageNeighbours);
  const endPage = Math.min(safeTotalPages, currentPage + pageNeighbours);

  const items = [];

  // ⏮ First
  if (startPage > 1) {
    items.push(
      <button
        key="first"
        disabled={loading}
        onClick={() => onPageChange(1)}
        className="size-10 flex items-center justify-center rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:bg-slate-50 dark:hover:bg-dark-bg hover:text-primary transition-all disabled:opacity-50 shadow-sm"
      >
        <FiChevronsLeft className="size-4" />
      </button>
    );
  }

  // ◀ Prev
  if (currentPage > 1) {
    items.push(
      <button
        key="prev"
        disabled={loading}
        onClick={() => onPageChange(currentPage - 1)}
        className="size-10 flex items-center justify-center rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:bg-slate-50 dark:hover:bg-dark-bg hover:text-primary transition-all disabled:opacity-50 shadow-sm"
      >
        <FiChevronLeft className="size-4" />
      </button>
    );
  }

  // ...
  if (startPage > 2) {
    items.push(<span key="start-ellipsis" className="px-2 text-slate-400 dark:text-dark-text-secondary font-black">...</span>);
  }

  // Pages
  for (let i = startPage; i <= endPage; i++) {
    const isActive = i === currentPage;
    items.push(
      <button
        key={i}
        disabled={loading}
        onClick={() => onPageChange(i)}
        className={`size-10 flex items-center justify-center rounded-xl font-bold transition-all shadow-sm ${
          isActive 
            ? "bg-primary text-white shadow-lg shadow-primary/25 border border-primary" 
            : "bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:bg-slate-50 dark:hover:bg-dark-bg hover:border-slate-300 dark:hover:border-dark-text-secondary"
        }`}
      >
        {i}
      </button>
    );
  }

  // ...
  if (endPage < safeTotalPages - 1) {
    items.push(<span key="end-ellipsis" className="px-2 text-slate-400 dark:text-dark-text-secondary font-black">...</span>);
  }

  // ▶ Next
  if (currentPage < safeTotalPages) {
    items.push(
      <button
        key="next"
        disabled={loading}
        onClick={() => onPageChange(currentPage + 1)}
        className="size-10 flex items-center justify-center rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:bg-slate-50 dark:hover:bg-dark-bg hover:text-primary transition-all disabled:opacity-50 shadow-sm"
      >
        <FiChevronRight className="size-4" />
      </button>
    );
  }

  // ⏮ Last
  if (endPage < safeTotalPages) {
    items.push(
      <button
        key="last"
        disabled={loading}
        onClick={() => onPageChange(safeTotalPages)}
        className="size-10 flex items-center justify-center rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:bg-slate-50 dark:hover:bg-dark-bg hover:text-primary transition-all disabled:opacity-50 shadow-sm"
      >
        <FiChevronsRight className="size-4" />
      </button>
    );
  }

  return <div className={className}>{items}</div>;
};

export default AppPagination;
