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
} from "lucide-react";
import React, { useState, useEffect } from "react";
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

const priceFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

const QUICK_SUGGESTIONS = ["iPhone", "Laptop", "Samsung", "Tai nghe", "ORD-"];

const QUICK_MODULES = [
  {
    to: "/admin/orders",
    label: "Quản lý đơn hàng",
    desc: "Theo dõi, duyệt hủy & hoàn trả",
    icon: FiShoppingBag,
    tone: "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]",
  },
  {
    to: "/admin/products",
    label: "Kho sản phẩm",
    desc: "Cập nhật giá, SKU & tồn kho",
    icon: FiPackage,
    tone: "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]",
  },
  {
    to: "/admin/users",
    label: "Khách hàng",
    desc: "Phân quyền & lịch sử hoạt động",
    icon: FiUsers,
    tone: "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]",
  },
  {
    to: "/admin/revenue",
    label: "Báo cáo doanh thu",
    desc: "Phân tích biểu đồ & tăng trưởng",
    icon: BarChart3,
    tone: "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]",
  },
  {
    to: "/admin/payment",
    label: "Giao dịch thanh toán",
    desc: "Đối soát VNPay, COD & hoàn tiền",
    icon: CreditCard,
    tone: "text-[var(--adm-sky)] bg-[var(--adm-sky-soft)]",
  },
  {
    to: "/admin/vouchers",
    label: "Mã giảm giá",
    desc: "Thiết lập chiến dịch khuyến mãi",
    icon: TicketPercent,
    tone: "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]",
  },
];

const AdminSearch = () => {
  const { t } = useTranslation("admin");
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const trimmedQuery = query.trim();

  const [inputValue, setInputValue] = useState(query);
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  const submitSearch = (val) => {
    const next = val.trim();
    if (!next) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ q: next }, { replace: true });
    }
    setActiveTab("all");
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    submitSearch(inputValue);
  };

  const {
    data: results = { products: [], orders: [], users: [] },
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
        };
      }
      throw new Error(res?.errMessage || "ADMIN_SEARCH_FAILED");
    },
  });

  const prodCount = results?.products?.length || 0;
  const orderCount = results?.orders?.length || 0;
  const userCount = results?.users?.length || 0;
  const totalCount = prodCount + orderCount + userCount;

  const tabs = [
    { id: "all", label: "Tất cả", count: totalCount },
    { id: "products", label: "Sản phẩm", count: prodCount, icon: FiPackage },
    { id: "orders", label: "Đơn hàng", count: orderCount, icon: FiShoppingBag },
    { id: "users", label: "Khách hàng", count: userCount, icon: FiUsers },
  ];

  const showProducts = activeTab === "all" || activeTab === "products";
  const showOrders = activeTab === "all" || activeTab === "orders";
  const showUsers = activeTab === "all" || activeTab === "users";

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-3">
          <span className="size-10 rounded-xl adm-btn-primary flex items-center justify-center shrink-0">
            <FiSearch className="size-5" />
          </span>
          <span>Tìm kiếm toàn cục</span>
        </span>
      }
      subtitle="Tra cứu tức thì sản phẩm, đơn hàng, mã giao dịch và khách hàng trên toàn hệ thống."
      badge={
        trimmedQuery ? (
          <span className="px-3 py-1 rounded-full bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-xs font-semibold adm-mono text-[var(--adm-accent)]">
            {totalCount} kết quả
          </span>
        ) : null
      }
    >
      {/* Prominent Live Search Hero Card */}
      <div className="adm-panel p-5 sm:p-6 space-y-4">
        <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <FiSearch className="size-5 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--adm-accent)] pointer-events-none" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập tên sản phẩm, SKU, mã đơn hàng (#ORD-...), tên hoặc email khách hàng..."
              className="w-full h-12 pl-12 pr-10 rounded-xl bg-[var(--adm-surface-2)] focus:bg-[var(--adm-surface-1)] border border-[var(--adm-border-strong)] focus:border-[var(--adm-accent)] focus:ring-4 focus:ring-[var(--adm-accent-soft)] text-sm font-medium text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)] outline-none transition-all"
            />
            {inputValue && (
              <button
                type="button"
                onClick={() => {
                  setInputValue("");
                  submitSearch("");
                }}
                aria-label="Xóa từ khóa"
                className="size-7 rounded-lg absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-3)] transition-colors cursor-pointer"
              >
                <FiX className="size-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="h-12 px-6 rounded-xl adm-btn-primary text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
          >
            <FiSearch className="size-4" />
            <span>Tìm kiếm</span>
          </button>
        </form>

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--adm-text-3)] mr-1">
            <Sparkles className="size-3.5 text-[var(--adm-accent)]" />
            Gợi ý nhanh:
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
              Truy cập nhanh phân hệ quản trị
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {QUICK_MODULES.map((mod) => {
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
            title={`Không tìm thấy kết quả cho "${query}"`}
            description="Hãy thử từ khóa ngắn hơn, kiểm tra lại mã đơn hàng hoặc chọn một gợi ý tìm kiếm ở phía trên."
            actionLabel="Xóa tìm kiếm"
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
                  <span>Sản phẩm phù hợp</span>
                  <span className="text-xs adm-mono text-[var(--adm-text-3)]">({prodCount})</span>
                </h2>
                <Link
                  to={`/admin/products?search=${encodeURIComponent(trimmedQuery)}`}
                  className="text-xs font-semibold text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
                >
                  <span>Xem trong kho</span>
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
                      alt={p.name || "Sản phẩm"}
                      variant="table"
                      fallbackType="product"
                      className="size-16 rounded-xl shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-sm font-semibold text-[var(--adm-text-1)] line-clamp-1 group-hover:text-[var(--adm-accent)] transition-colors">
                        {p.name}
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
                          <span>Sửa</span>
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
                  <span>Đơn hàng phù hợp</span>
                  <span className="text-xs adm-mono text-[var(--adm-text-3)]">({orderCount})</span>
                </h2>
                <Link
                  to={`/admin/orders?search=${encodeURIComponent(trimmedQuery)}`}
                  className="text-xs font-semibold text-[var(--adm-accent)] hover:underline inline-flex items-center gap-1"
                >
                  <span>Quản lý đơn hàng</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto adm-scrollbar">
                <table className="w-full text-left min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/50">
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Mã đơn</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Khách hàng</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Ngày đặt</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">Tổng tiền</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center">Trạng thái</th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">Chi tiết</th>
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
                          #{o.orderCode}
                        </td>
                        <td className="px-5 py-3.5 text-sm font-medium text-[var(--adm-text-1)]">
                          {o.user?.username || "Ẩn danh"}
                        </td>
                        <td className="px-5 py-3.5 text-xs adm-mono text-[var(--adm-text-3)]">
                          {o.createdAt ? new Date(o.createdAt).toLocaleDateString("vi-VN") : "—"}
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
                  <span>Khách hàng phù hợp</span>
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
                          {u.username}
                        </p>
                        <p className="text-xs text-[var(--adm-text-3)] truncate">
                          {u.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/users?editId=${u.id}`)}
                      className="h-9 px-3.5 rounded-xl bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-1)] hover:text-white border border-[var(--adm-border)] hover:border-transparent text-xs font-semibold transition-all cursor-pointer shrink-0"
                    >
                      Quản lý
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </AdminPageShell>
  );
};

export default AdminSearch;
