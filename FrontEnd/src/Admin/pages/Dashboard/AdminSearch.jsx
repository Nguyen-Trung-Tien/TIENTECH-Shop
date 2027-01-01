import {
  Search as FiSearch,
  Package as FiPackage,
  ShoppingBag as FiShoppingBag,
  Users as FiUsers,
  Pencil as FiEdit2,
  Eye as FiEye,
  X as FiX,
  ArrowRight,
  Sparkles,
  BarChart3,
  CreditCard,
  TicketPercent,
  Layers,
  Clock,
  Loader2,
  Compass,
  ShieldCheck,
  ArrowLeftRight,
  Receipt,
  MessageSquareText,
  Newspaper,
  Tag,
  FolderTree,
  Boxes,
  Settings,
  Award,
  Headphones,
} from "lucide-react";
import React, { useState, useEffect, useMemo, useRef } from "react";
import MediaThumb from "../../components/MediaThumb";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { globalSearchApi } from "../../../api/adminApi";
import { queryKeys } from "../../../features/shared/queries/queryKeys";
import { getProductImage } from "../../../utils/imageHelper";
import { AdminTableSkeleton } from "../../../components/Loading";
import AdminPageShell from "../../components/AdminPageShell";
import { EmptyState, ErrorState } from "../../../components/ui";
import { getAdminDomains } from "../../config/adminNavigation";

const RECENT_SEARCHES_KEY = "tientech_admin_recent_searches";
const MAX_RECENT_SEARCHES = 6;

const priceFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

const QUICK_SUGGESTIONS = ["iPhone", "Laptop", "Samsung", "Tai nghe", "ORD-"];

const getQuickModules = (t) => [
  {
    to: "/admin/orders",
    label: t("search.modules.orders.label"),
    desc: t("search.modules.orders.desc"),
    icon: FiShoppingBag,
    tone: "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]",
  },
  {
    to: "/admin/products",
    label: t("search.modules.products.label"),
    desc: t("search.modules.products.desc"),
    icon: FiPackage,
    tone: "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]",
  },
  {
    to: "/admin/users",
    label: t("search.modules.users.label"),
    desc: t("search.modules.users.desc"),
    icon: FiUsers,
    tone: "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]",
  },
  {
    to: "/admin/revenue",
    label: t("search.modules.revenue.label"),
    desc: t("search.modules.revenue.desc"),
    icon: BarChart3,
    tone: "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]",
  },
  {
    to: "/admin/payment",
    label: t("search.modules.payment.label"),
    desc: t("search.modules.payment.desc"),
    icon: CreditCard,
    tone: "text-[var(--adm-sky)] bg-[var(--adm-sky-soft)]",
  },
  {
    to: "/admin/vouchers",
    label: t("search.modules.vouchers.label"),
    desc: t("search.modules.vouchers.desc"),
    icon: TicketPercent,
    tone: "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]",
  },
  {
    to: "/admin/warranties",
    label: t("search.modules.warranties.label"),
    desc: t("search.modules.warranties.desc"),
    icon: ShieldCheck,
    tone: "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]",
  },
  {
    to: "/admin/trade-in",
    label: t("search.modules.tradeIn.label"),
    desc: t("search.modules.tradeIn.desc"),
    icon: ArrowLeftRight,
    tone: "text-[var(--adm-sky)] bg-[var(--adm-sky-soft)]",
  },
  {
    to: "/admin/invoices",
    label: t("search.modules.invoices.label"),
    desc: t("search.modules.invoices.desc"),
    icon: Receipt,
    tone: "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]",
  },
  {
    to: "/admin/contacts",
    label: t("search.modules.contacts.label"),
    desc: t("search.modules.contacts.desc"),
    icon: MessageSquareText,
    tone: "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]",
  },
  {
    to: "/admin/live-chat",
    label: t("search.modules.liveChat.label"),
    desc: t("search.modules.liveChat.desc"),
    icon: Headphones,
    tone: "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]",
  },
  {
    to: "/admin/articles",
    label: t("search.modules.articles.label"),
    desc: t("search.modules.articles.desc"),
    icon: Newspaper,
    tone: "text-[var(--adm-sky)] bg-[var(--adm-sky-soft)]",
  },
  {
    to: "/admin/inventory",
    label: t("search.modules.inventory.label"),
    desc: t("search.modules.inventory.desc"),
    icon: Boxes,
    tone: "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]",
  },
  {
    to: "/admin/loyalty",
    label: t("search.modules.loyalty.label"),
    desc: t("search.modules.loyalty.desc"),
    icon: Award,
    tone: "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]",
  },
  {
    to: "/admin/settings",
    label: t("search.modules.settings.label"),
    desc: t("search.modules.settings.desc"),
    icon: Settings,
    tone: "text-[var(--adm-text-2)] bg-[var(--adm-surface-2)]",
  },
];

const readRecentSearches = () => {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT_SEARCHES) : [];
  } catch {
    return [];
  }
};

const normalizeVi = (str = "") =>
  String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const HighlightText = ({ text = "", keyword = "" }) => {
  const safeText = String(text || "");
  const cleanKey = String(keyword || "").trim();
  if (!cleanKey) return <>{safeText}</>;

  const idx = safeText.toLowerCase().indexOf(cleanKey.toLowerCase());
  if (idx === -1) return <>{safeText}</>;

  return (
    <>
      {safeText.slice(0, idx)}
      <mark className="bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] rounded px-0.5 font-semibold">
        {safeText.slice(idx, idx + cleanKey.length)}
      </mark>
      {safeText.slice(idx + cleanKey.length)}
    </>
  );
};

const AdminSearch = () => {
  const { t, i18n } = useTranslation("admin");
  const quickModules = useMemo(() => getQuickModules(t), [t]);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const trimmedQuery = query.trim();

  const [inputValue, setInputValue] = useState(query);
  const [debouncedInput, setDebouncedInput] = useState(query.trim());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [activeTab, setActiveTab] = useState("all");
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());

  const containerRef = useRef(null);

  // Sync URL query to input
  useEffect(() => {
    setInputValue(query);
    setDebouncedInput(query.trim());
  }, [query]);

  // Debounce live typing for smart autocomplete
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedInput(inputValue.trim());
    }, 240);
    return () => clearTimeout(timer);
  }, [inputValue]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [dropdownOpen]);

  const saveRecentSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_RECENT_SEARCHES,
      );
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const removeRecentSearch = (term) => {
    setRecentSearches((prev) => {
      const next = prev.filter((item) => item !== term);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore storage errors
    }
  };

  const submitSearch = (val) => {
    const next = val.trim();
    setDropdownOpen(false);
    setHighlightedIdx(-1);
    if (!next) {
      setSearchParams({}, { replace: true });
    } else {
      saveRecentSearch(next);
      setSearchParams({ q: next }, { replace: true });
    }
    setActiveTab("all");
  };

  // All admin routes for smart page suggestions
  const allNavItems = useMemo(() => {
    const domains = getAdminDomains(t);
    return domains.flatMap((d) =>
      d.items.map((item) => ({
        to: item.to,
        label: item.label,
        group: d.label,
        icon: item.icon,
      })),
    );
  }, [t]);

  const matchedPages = useMemo(() => {
    const clean = normalizeVi(inputValue.trim());
    if (!clean) return [];
    return allNavItems
      .filter(
        (item) =>
          normalizeVi(item.label).includes(clean) ||
          normalizeVi(item.group).includes(clean) ||
          normalizeVi(item.to).includes(clean),
      )
      .slice(0, 4);
  }, [allNavItems, inputValue]);

  // Live autocomplete query (runs as user types)
  const { data: suggestData, isFetching: suggestFetching } = useQuery({
    queryKey: queryKeys.admin.search(debouncedInput),
    enabled: dropdownOpen && debouncedInput.length >= 2,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await globalSearchApi(debouncedInput);
      if (res && res.errCode === 0) {
        return {
          products: res.data?.products || [],
          orders: res.data?.orders || [],
          users: res.data?.users || [],
        };
      }
      return { products: [], orders: [], users: [] };
    },
  });

  // Main results query (synced to URL ?q=)
  const {
    data: results = {
      products: [],
      orders: [],
      users: [],
      warranties: [],
      vouchers: [],
      articles: [],
      brands: [],
      categories: [],
      invoices: [],
      tickets: [],
      tradeIns: [],
    },
    isLoading: loading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.admin.search(trimmedQuery),
    enabled: Boolean(trimmedQuery),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await globalSearchApi(trimmedQuery);
      if (res && res.errCode === 0) {
        return {
          products: res.data?.products || [],
          orders: res.data?.orders || [],
          users: res.data?.users || [],
          warranties: res.data?.warranties || [],
          vouchers: res.data?.vouchers || [],
          articles: res.data?.articles || [],
          brands: res.data?.brands || [],
          categories: res.data?.categories || [],
          invoices: res.data?.invoices || [],
          tickets: res.data?.tickets || [],
          tradeIns: res.data?.tradeIns || [],
        };
      }
      throw new Error(res?.errMessage || "ADMIN_SEARCH_FAILED");
    },
  });

  // Flatten keyboard-navigable suggestions
  const flatSuggestions = useMemo(() => {
    const list = [];
    const typing = inputValue.trim();
    if (!typing) {
      recentSearches.forEach((term) => {
        list.push({ type: "recent", id: `recent-${term}`, term });
      });
      return list;
    }

    matchedPages.forEach((pg) => {
      list.push({ type: "page", id: `page-${pg.to}`, ...pg });
    });

    (suggestData?.products || []).slice(0, 4).forEach((p) => {
      list.push({ type: "product", id: `prod-${p.id}`, data: p });
    });
    (suggestData?.orders || []).slice(0, 3).forEach((o) => {
      list.push({ type: "order", id: `order-${o.id}`, data: o });
    });
    (suggestData?.users || []).slice(0, 3).forEach((u) => {
      list.push({ type: "user", id: `user-${u.id}`, data: u });
    });

    return list;
  }, [inputValue, recentSearches, matchedPages, suggestData]);

  const handleSelectSuggestion = (item) => {
    setDropdownOpen(false);
    setHighlightedIdx(-1);
    if (item.type === "recent") {
      setInputValue(item.term);
      submitSearch(item.term);
    } else if (item.type === "page") {
      navigate(item.to);
    } else if (item.type === "product") {
      saveRecentSearch(item.data.name || inputValue);
      navigate(`/admin/product/edit/${item.data.id}`);
    } else if (item.type === "order") {
      saveRecentSearch(item.data.orderCode || inputValue);
      navigate(`/admin/orders?search=${encodeURIComponent(item.data.orderCode || "")}`);
    } else if (item.type === "user") {
      saveRecentSearch(item.data.username || item.data.email || inputValue);
      navigate(`/admin/users?editId=${item.data.id}`);
    }
  };

  const handleInputKeyDown = (e) => {
    if (!dropdownOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setDropdownOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setDropdownOpen(false);
      setHighlightedIdx(-1);
      return;
    }
    if (e.key === "ArrowDown" && flatSuggestions.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % flatSuggestions.length);
    } else if (e.key === "ArrowUp" && flatSuggestions.length > 0) {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev <= 0 ? flatSuggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter" && highlightedIdx >= 0 && flatSuggestions[highlightedIdx]) {
      e.preventDefault();
      handleSelectSuggestion(flatSuggestions[highlightedIdx]);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitSearch(inputValue);
  };

  const prodCount = results?.products?.length || 0;
  const orderCount = results?.orders?.length || 0;
  const userCount = results?.users?.length || 0;
  const warrantyCount = results?.warranties?.length || 0;
  const voucherCount = results?.vouchers?.length || 0;
  const articleCount = results?.articles?.length || 0;
  const brandCount = results?.brands?.length || 0;
  const categoryCount = results?.categories?.length || 0;
  const invoiceCount = results?.invoices?.length || 0;
  const ticketCount = results?.tickets?.length || 0;
  const tradeInCount = results?.tradeIns?.length || 0;
  const totalCount =
    prodCount +
    orderCount +
    userCount +
    warrantyCount +
    voucherCount +
    articleCount +
    brandCount +
    categoryCount +
    invoiceCount +
    ticketCount +
    tradeInCount;

  const tabs = [
    { id: "all", label: t("search.tabs.all"), count: totalCount },
    { id: "products", label: t("search.tabs.products"), count: prodCount, icon: FiPackage },
    { id: "orders", label: t("search.tabs.orders"), count: orderCount, icon: FiShoppingBag },
    { id: "users", label: t("search.tabs.users"), count: userCount, icon: FiUsers },
    ...(warrantyCount > 0 ? [{ id: "warranties", label: t("search.tabs.warranties"), count: warrantyCount, icon: ShieldCheck }] : []),
    ...(voucherCount > 0 ? [{ id: "vouchers", label: t("search.tabs.vouchers"), count: voucherCount, icon: TicketPercent }] : []),
    ...(articleCount > 0 ? [{ id: "articles", label: t("search.tabs.articles"), count: articleCount, icon: Newspaper }] : []),
    ...(brandCount > 0 ? [{ id: "brands", label: t("search.tabs.brands"), count: brandCount, icon: Tag }] : []),
    ...(categoryCount > 0 ? [{ id: "categories", label: t("search.tabs.categories"), count: categoryCount, icon: FolderTree }] : []),
    ...(invoiceCount > 0 ? [{ id: "invoices", label: t("search.tabs.invoices"), count: invoiceCount, icon: Receipt }] : []),
    ...(ticketCount > 0 ? [{ id: "tickets", label: t("search.tabs.tickets"), count: ticketCount, icon: MessageSquareText }] : []),
    ...(tradeInCount > 0 ? [{ id: "tradeIns", label: t("search.tabs.tradeIns"), count: tradeInCount, icon: ArrowLeftRight }] : []),
  ];

  const showProducts = activeTab === "all" || activeTab === "products";
  const showOrders = activeTab === "all" || activeTab === "orders";
  const showUsers = activeTab === "all" || activeTab === "users";
  const showWarranties = activeTab === "all" || activeTab === "warranties";
  const showVouchers = activeTab === "all" || activeTab === "vouchers";
  const showArticles = activeTab === "all" || activeTab === "articles";
  const showBrands = activeTab === "all" || activeTab === "brands";
  const showCategories = activeTab === "all" || activeTab === "categories";
  const showInvoices = activeTab === "all" || activeTab === "invoices";
  const showTickets = activeTab === "all" || activeTab === "tickets";
  const showTradeIns = activeTab === "all" || activeTab === "tradeIns";

  const showDropdown =
    dropdownOpen &&
    ((!inputValue.trim() && recentSearches.length > 0) ||
      inputValue.trim().length > 0);

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-3">
          <span className="size-10 rounded-xl adm-btn-primary flex items-center justify-center shrink-0">
            <FiSearch className="size-5" />
          </span>
          <span>{t("search.title")}</span>
        </span>
      }
      subtitle={t("search.subtitle")}
      badge={
        trimmedQuery ? (
          <span className="px-3 py-1 rounded-full bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-xs font-semibold adm-mono text-[var(--adm-accent)]">
            {t("search.resultsBadge", { count: totalCount })}
          </span>
        ) : null
      }
    >
      {/* Live Smart Search Hero Card */}
      <div className="adm-panel p-5 sm:p-6 space-y-4 overflow-visible relative z-20">
        <div ref={containerRef} className="relative">
          <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <FiSearch className="size-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--adm-accent)] pointer-events-none" />
              <input
                type="text"
                role="combobox"
                aria-expanded={showDropdown}
                aria-autocomplete="list"
                autoComplete="off"
                value={inputValue}
                onFocus={() => setDropdownOpen(true)}
                onKeyDown={handleInputKeyDown}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setDropdownOpen(true);
                  setHighlightedIdx(-1);
                }}
                placeholder={t("search.placeholder")}
                className="w-full h-12 pl-12 pr-20 rounded-xl bg-[var(--adm-surface-2)] focus:bg-[var(--adm-surface-1)] border border-[var(--adm-border-strong)] focus:border-[var(--adm-accent)] focus:ring-4 focus:ring-[var(--adm-accent-soft)] text-sm font-medium text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)] outline-none transition-all"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {suggestFetching && inputValue.trim().length >= 2 && (
                  <Loader2 className="size-4 animate-spin text-[var(--adm-accent)] mr-1" />
                )}
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue("");
                      setDebouncedInput("");
                      submitSearch("");
                    }}
                    aria-label={t("search.clearKeyword")}
                    className="size-7 rounded-lg flex items-center justify-center text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-3)] transition-colors cursor-pointer"
                  >
                    <FiX className="size-4" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="h-12 px-6 rounded-xl adm-btn-primary text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
            >
              <FiSearch className="size-4" />
              <span>{t("search.submit")}</span>
            </button>
          </form>

          {/* Smart Live Suggestions Dropdown */}
          {showDropdown && (
            <div
              role="listbox"
              className="absolute left-0 right-0 sm:right-[140px] top-full mt-2 rounded-2xl bg-[var(--adm-surface-1)] border border-[var(--adm-border-strong)] shadow-[var(--adm-shadow-panel)] overflow-hidden z-40 max-h-[420px] overflow-y-auto adm-scrollbar"
            >
              {!inputValue.trim() ? (
                <div className="p-2">
                  <div className="px-3 py-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
                      <Clock className="size-3.5" />
                      {t("search.recentTitle")}
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-[11px] font-medium text-[var(--adm-rose)] hover:underline cursor-pointer"
                    >
                      {t("search.clearAll")}
                    </button>
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {recentSearches.map((term, idx) => {
                      const active = highlightedIdx === idx;
                      return (
                        <div
                          key={term}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl cursor-pointer transition-colors ${
                            active
                              ? "bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]"
                              : "hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
                          }`}
                          onMouseEnter={() => setHighlightedIdx(idx)}
                          onClick={() => handleSelectSuggestion({ type: "recent", term })}
                        >
                          <span className="flex items-center gap-2.5 text-sm truncate">
                            <Clock className="size-3.5 text-[var(--adm-text-3)] shrink-0" />
                            <span className="truncate">{term}</span>
                          </span>
                          <button
                            type="button"
                            aria-label={t("search.removeRecent", { term })}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeRecentSearch(term);
                            }}
                            className="size-6 rounded-md flex items-center justify-center text-[var(--adm-text-3)] hover:text-[var(--adm-rose)] hover:bg-[var(--adm-rose-soft)] cursor-pointer shrink-0"
                          >
                            <FiX className="size-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-2 space-y-2">
                  {/* Matched Pages */}
                  {matchedPages.length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] inline-flex items-center gap-1.5">
                        <Compass className="size-3.5" />
                        {t("search.pagesTitle")}
                      </p>
                      <div className="space-y-0.5">
                        {matchedPages.map((pg, i) => {
                          const Icon = pg.icon;
                          const flatIdx = flatSuggestions.findIndex((s) => s.id === `page-${pg.to}`);
                          const active = highlightedIdx === flatIdx;
                          return (
                            <button
                              key={`${pg.to}-${i}`}
                              type="button"
                              onMouseEnter={() => setHighlightedIdx(flatIdx)}
                              onClick={() => handleSelectSuggestion({ type: "page", ...pg })}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                active ? "bg-[var(--adm-accent-soft)]" : "hover:bg-[var(--adm-surface-2)]"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span className="size-7 rounded-lg bg-[var(--adm-surface-2)] text-[var(--adm-accent)] flex items-center justify-center shrink-0">
                                  <Icon className="size-3.5" />
                                </span>
                                <span className="text-sm font-medium text-[var(--adm-text-1)] truncate">
                                  <HighlightText text={pg.label} keyword={inputValue} />
                                </span>
                              </span>
                              <span className="text-[11px] text-[var(--adm-text-3)] shrink-0">
                                {pg.group}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Loading Skeleton inside dropdown */}
                  {suggestFetching && !suggestData && inputValue.trim().length >= 2 && (
                    <div className="px-3 py-2 space-y-2 animate-pulse">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="flex items-center gap-3">
                          <div className="size-9 rounded-lg bg-[var(--adm-surface-2)] shrink-0" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-3 w-2/3 rounded bg-[var(--adm-surface-2)]" />
                            <div className="h-2.5 w-1/3 rounded bg-[var(--adm-surface-2)]" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Matched Products */}
                  {(suggestData?.products || []).length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] inline-flex items-center gap-1.5">
                        <FiPackage className="size-3.5 text-[var(--adm-accent)]" />
                        {t("search.suggestedProducts")}
                      </p>
                      <div className="space-y-0.5">
                        {suggestData.products.slice(0, 4).map((p) => {
                          const flatIdx = flatSuggestions.findIndex((s) => s.id === `prod-${p.id}`);
                          const active = highlightedIdx === flatIdx;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onMouseEnter={() => setHighlightedIdx(flatIdx)}
                              onClick={() => handleSelectSuggestion({ type: "product", data: p })}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                active ? "bg-[var(--adm-accent-soft)]" : "hover:bg-[var(--adm-surface-2)]"
                              }`}
                            >
                              <span className="flex items-center gap-3 min-w-0">
                                <MediaThumb
                                  src={getProductImage(p)}
                                  alt={p.name}
                                  variant="table"
                                  fallbackType="product"
                                  className="size-9 rounded-lg shrink-0"
                                />
                                <span className="min-w-0">
                                  <span className="block text-sm font-medium text-[var(--adm-text-1)] truncate">
                                    <HighlightText text={p.name} keyword={inputValue} />
                                  </span>
                                  <span className="block text-[11px] adm-mono text-[var(--adm-text-3)]">
                                    SKU: {p.sku || "N/A"}
                                  </span>
                                </span>
                              </span>
                              <span className="text-xs font-semibold adm-mono text-[var(--adm-emerald)] shrink-0">
                                {priceFormatter.format(p.basePrice || 0)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Matched Orders */}
                  {(suggestData?.orders || []).length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] inline-flex items-center gap-1.5">
                        <FiShoppingBag className="size-3.5 text-[var(--adm-emerald)]" />
                        {t("search.suggestedOrders")}
                      </p>
                      <div className="space-y-0.5">
                        {suggestData.orders.slice(0, 3).map((o) => {
                          const flatIdx = flatSuggestions.findIndex((s) => s.id === `order-${o.id}`);
                          const active = highlightedIdx === flatIdx;
                          return (
                            <button
                              key={o.id}
                              type="button"
                              onMouseEnter={() => setHighlightedIdx(flatIdx)}
                              onClick={() => handleSelectSuggestion({ type: "order", data: o })}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                active ? "bg-[var(--adm-accent-soft)]" : "hover:bg-[var(--adm-surface-2)]"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span className="size-8 rounded-lg bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)] flex items-center justify-center shrink-0">
                                  <FiShoppingBag className="size-3.5" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold adm-mono text-[var(--adm-text-1)] truncate">
                                    #<HighlightText text={o.orderCode || String(o.id)} keyword={inputValue} />
                                  </span>
                                  <span className="block text-[11px] text-[var(--adm-text-3)] truncate">
                                    {o.user?.username || t("search.customerFallback")} · {o.status}
                                  </span>
                                </span>
                              </span>
                              <span className="text-xs font-semibold adm-mono text-[var(--adm-text-1)] shrink-0">
                                {priceFormatter.format(o.totalPrice || 0)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Matched Users */}
                  {(suggestData?.users || []).length > 0 && (
                    <div>
                      <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] inline-flex items-center gap-1.5">
                        <FiUsers className="size-3.5 text-[var(--adm-rose)]" />
                        {t("search.suggestedUsers")}
                      </p>
                      <div className="space-y-0.5">
                        {suggestData.users.slice(0, 3).map((u) => {
                          const flatIdx = flatSuggestions.findIndex((s) => s.id === `user-${u.id}`);
                          const active = highlightedIdx === flatIdx;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onMouseEnter={() => setHighlightedIdx(flatIdx)}
                              onClick={() => handleSelectSuggestion({ type: "user", data: u })}
                              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                active ? "bg-[var(--adm-accent-soft)]" : "hover:bg-[var(--adm-surface-2)]"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span className="size-8 rounded-lg adm-btn-primary flex items-center justify-center text-xs font-bold shrink-0">
                                  {u.username?.charAt(0).toUpperCase() || "U"}
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-sm font-medium text-[var(--adm-text-1)] truncate">
                                    <HighlightText text={u.username || u.email} keyword={inputValue} />
                                  </span>
                                  <span className="block text-[11px] text-[var(--adm-text-3)] truncate">
                                    <HighlightText text={u.email} keyword={inputValue} />
                                  </span>
                                </span>
                              </span>
                              <ArrowRight className="size-3.5 text-[var(--adm-text-3)] shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Footer: View all results */}
                  <div className="pt-1 border-t border-[var(--adm-border)]">
                    <button
                      type="button"
                      onClick={() => submitSearch(inputValue)}
                      className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-semibold text-[var(--adm-accent)] hover:bg-[var(--adm-accent-soft)] transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FiSearch className="size-3.5" />
                        {t("search.viewAllResults", { query: inputValue.trim() })}
                      </span>
                      <span className="text-[10px] adm-mono px-1.5 py-0.5 rounded bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-3)]">
                        Enter ↵
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--adm-text-3)] mr-1">
            <Sparkles className="size-3.5 text-[var(--adm-accent)]" />
            {t("search.quickSuggestionsLabel")}
          </span>
          {QUICK_SUGGESTIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setInputValue(chip);
                submitSearch(chip);
              }}
              className="px-3 py-1.5 rounded-full bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-soft)] border border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-accent)] transition-all cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* State 1: Empty Query -> Useful Module Hub */}
      {!trimmedQuery ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Layers className="size-4 text-[var(--adm-accent)]" />
            <h2 className="text-sm font-semibold text-[var(--adm-text-1)]">
              {t("search.quickModulesTitle")}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {quickModules.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="adm-panel p-5 flex items-start justify-between gap-4 hover:-translate-y-0.5 hover:border-[var(--adm-accent-border)] transition-all duration-200 group"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${mod.tone}`}
                    >
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--adm-text-1)] group-hover:text-[var(--adm-accent)] transition-colors truncate">
                        {mod.label}
                      </p>
                      <p className="text-xs text-[var(--adm-text-3)] mt-1 leading-relaxed">
                        {mod.desc}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 text-[var(--adm-text-3)] group-hover:text-[var(--adm-accent)] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </Link>
              );
            })}
          </div>
        </div>
      ) : isError ? (
        <div className="adm-panel p-8">
          <ErrorState
            title={t("search.errorTitle")}
            retryText={t("aiInsights.retry")}
            onRetry={() => refetch()}
          />
        </div>
      ) : loading ? (
        <div className="adm-panel p-6">
          <AdminTableSkeleton rows={5} cols={5} />
        </div>
      ) : totalCount === 0 ? (
        <div className="adm-panel p-10">
          <EmptyState
            icon={FiSearch}
            title={t("search.noResultsTitle", { query })}
            description={t("search.noResultsDesc")}
            actionLabel={t("search.clearSearch")}
            onAction={() => submitSearch("")}
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto adm-scrollbar pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-10 px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "adm-btn-primary font-semibold"
                      : "bg-[var(--adm-surface-1)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] border border-[var(--adm-border)] hover:border-[var(--adm-border-strong)] shadow-2xs"
                  }`}
                >
                  {Icon && <Icon className="size-4 shrink-0" />}
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs adm-mono font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[var(--adm-surface-2)] text-[var(--adm-text-3)]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Products Section */}
          {showProducts && prodCount > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--adm-text-1)]">
                  <FiPackage className="size-4 text-[var(--adm-accent)]" />
                  <span>{t("search.matchedProducts")}</span>
                  <span className="text-xs adm-mono text-[var(--adm-text-3)]">({prodCount})</span>
                </h2>
                <Link
                  to={`/admin/products?search=${encodeURIComponent(trimmedQuery)}`}
                  className="text-xs font-semibold text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
                >
                  <span>{t("search.viewInInventory")}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {results.products.map((p) => (
                  <div
                    key={p.id}
                    className="adm-panel p-4 flex items-center gap-4 hover:-translate-y-0.5 hover:border-[var(--adm-accent-border)] transition-all duration-200 group min-w-0"
                  >
                    <MediaThumb
                      src={getProductImage(p)}
                      alt={p.name || t("search.productAlt")}
                      variant="table"
                      fallbackType="product"
                      className="size-16 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-sm font-semibold text-[var(--adm-text-1)] line-clamp-1 group-hover:text-[var(--adm-accent)] transition-colors">
                        <HighlightText text={p.name} keyword={trimmedQuery} />
                      </h3>
                      <p className="text-xs adm-mono text-[var(--adm-text-3)] truncate">
                        SKU: {p.sku || "N/A"}
                      </p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-sm font-bold adm-mono text-[var(--adm-emerald)]">
                          {priceFormatter.format(p.basePrice || 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/product/edit/${p.id}`)}
                          className="h-8 px-3 rounded-lg bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-2)] hover:text-white border border-[var(--adm-border)] hover:border-transparent text-xs font-medium inline-flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <FiEdit2 className="size-3.5" />
                          <span>{t("search.edit")}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Orders Section */}
          {showOrders && orderCount > 0 && (
            <section className="adm-panel overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--adm-text-1)]">
                  <FiShoppingBag className="size-4 text-[var(--adm-emerald)]" />
                  <span>{t("search.matchedOrders")}</span>
                  <span className="text-xs adm-mono text-[var(--adm-text-3)]">({orderCount})</span>
                </h2>
                <Link
                  to={`/admin/orders?search=${encodeURIComponent(trimmedQuery)}`}
                  className="text-xs font-semibold text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
                >
                  <span>{t("search.manageOrders")}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto adm-scrollbar">
                <table className="w-full text-left min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/50">
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">{t("search.colOrderCode")}</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">{t("search.colCustomer")}</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">{t("search.colOrderDate")}</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">{t("search.colTotal")}</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center">{t("search.colStatus")}</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">{t("search.colDetails")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {results.orders.map((o) => (
                      <tr
                        key={o.id}
                        onClick={() => navigate(`/admin/orders?search=${o.orderCode}`)}
                        className="hover:bg-[var(--adm-surface-2)]/60 transition-colors cursor-pointer"
                      >
                        <td className="px-5 py-3.5 text-sm font-semibold adm-mono text-[var(--adm-accent)]">
                          #<HighlightText text={o.orderCode} keyword={trimmedQuery} />
                        </td>
                        <td className="px-5 py-3.5 text-sm font-medium text-[var(--adm-text-1)]">
                          <HighlightText text={o.user?.username || t("search.anonymous")} keyword={trimmedQuery} />
                        </td>
                        <td className="px-5 py-3.5 text-xs adm-mono text-[var(--adm-text-3)]">
                          {o.createdAt ? new Date(o.createdAt).toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN") : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm font-bold adm-mono text-[var(--adm-text-1)] text-right">
                          {priceFormatter.format(o.totalPrice || 0)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                              o.status === "delivered"
                                ? "bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)]"
                                : "bg-[var(--adm-amber-soft)] text-[var(--adm-amber)]"
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)]">
                            <FiEye className="size-4" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Users Section */}
          {showUsers && userCount > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--adm-text-1)]">
                  <FiUsers className="size-4 text-[var(--adm-rose)]" />
                  <span>{t("search.matchedUsers")}</span>
                  <span className="text-xs adm-mono text-[var(--adm-text-3)]">({userCount})</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.users.map((u) => (
                  <div
                    key={u.id}
                    className="adm-panel p-5 flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-[var(--adm-accent-border)] transition-all duration-200"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="size-11 rounded-xl adm-btn-primary flex items-center justify-center text-sm font-bold shrink-0">
                        {u.username?.charAt(0).toUpperCase() || "U"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--adm-text-1)] truncate">
                          <HighlightText text={u.username} keyword={trimmedQuery} />
                        </p>
                        <p className="text-xs text-[var(--adm-text-3)] truncate">
                          <HighlightText text={u.email} keyword={trimmedQuery} />
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/users?editId=${u.id}`)}
                      className="h-9 px-3.5 rounded-xl bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-1)] hover:text-white border border-[var(--adm-border)] hover:border-transparent text-xs font-semibold transition-all cursor-pointer shrink-0"
                    >
                      {t("search.manage")}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Extra Matched Entities */}
          {[
            { show: showWarranties, count: warrantyCount, list: results?.warranties, title: t("search.tabs.warranties"), icon: ShieldCheck, path: (x) => `/admin/warranties?search=${encodeURIComponent(x.serialOrImei || "")}`, primary: (x) => x.serialOrImei, secondary: (x) => `${x.status} | #${x.orderId}` },
            { show: showVouchers, count: voucherCount, list: results?.vouchers, title: t("search.tabs.vouchers"), icon: TicketPercent, path: (x) => `/admin/vouchers?search=${encodeURIComponent(x.code || "")}`, primary: (x) => x.code, secondary: (x) => x.name || x.type },
            { show: showArticles, count: articleCount, list: results?.articles, title: t("search.tabs.articles"), icon: Newspaper, path: (x) => `/admin/articles?search=${encodeURIComponent(x.title || "")}`, primary: (x) => x.title, secondary: (x) => `${x.category} | ${x.status}` },
            { show: showBrands, count: brandCount, list: results?.brands, title: t("search.tabs.brands"), icon: Tag, path: (x) => `/admin/brands?search=${encodeURIComponent(x.name || "")}`, primary: (x) => x.name, secondary: (x) => x.slug },
            { show: showCategories, count: categoryCount, list: results?.categories, title: t("search.tabs.categories"), icon: FolderTree, path: (x) => `/admin/categories?search=${encodeURIComponent(x.name || "")}`, primary: (x) => x.name, secondary: (x) => x.slug },
            { show: showInvoices, count: invoiceCount, list: results?.invoices, title: t("search.tabs.invoices"), icon: Receipt, path: (x) => `/admin/invoices?search=${encodeURIComponent(x.taxCode || "")}`, primary: (x) => x.companyName, secondary: (x) => `${x.taxCode} | ${x.status}` },
            { show: showTickets, count: ticketCount, list: results?.tickets, title: t("search.tabs.tickets"), icon: MessageSquareText, path: (x) => `/admin/contacts?search=${encodeURIComponent(x.ticketCode || "")}`, primary: (x) => x.subject, secondary: (x) => `${x.ticketCode} | ${x.name}` },
            { show: showTradeIns, count: tradeInCount, list: results?.tradeIns, title: t("search.tabs.tradeIns"), icon: ArrowLeftRight, path: (x) => `/admin/trade-in?search=${encodeURIComponent(x.requestCode || "")}`, primary: (x) => x.deviceModel, secondary: (x) => `${x.requestCode} | ${x.customerName}` },
          ]
            .filter((g) => g.show && g.count > 0)
            .map((g) => {
              const GroupIcon = g.icon;
              return (
                <section key={g.title} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--adm-text-1)]">
                      <GroupIcon className="size-4 text-[var(--adm-accent)]" />
                      <span>{g.title}</span>
                      <span className="text-xs adm-mono text-[var(--adm-text-3)]">({g.count})</span>
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {g.list.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(g.path(item))}
                        className="adm-panel p-4 text-left flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-[var(--adm-accent-border)] transition-all cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--adm-text-1)] truncate">
                            <HighlightText text={g.primary(item)} keyword={trimmedQuery} />
                          </p>
                          <p className="text-xs text-[var(--adm-text-3)] truncate">
                            {g.secondary(item)}
                          </p>
                        </div>
                        <ArrowRight className="size-4 text-[var(--adm-text-3)] shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
        </div>
      )}
    </AdminPageShell>
  );
};

export default AdminSearch;
