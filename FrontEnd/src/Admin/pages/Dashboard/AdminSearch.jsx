import {
  Search as FiSearch,
  Package as FiPackage,
  ShoppingBag as FiShoppingBag,
  Users as FiUsers,
  Pencil as FiEdit2,
  Eye as FiEye,
  X as FiX,
} from "lucide-react";
import React, { useState } from "react";
import MediaThumb from "../../components/MediaThumb";
import { useSearchParams, useNavigate } from "react-router-dom";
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

const AdminSearch = () => {
  const { t } = useTranslation("admin");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";
  const trimmedQuery = query.trim();
  const [activeTab, setActiveTab] = useState("all");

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
        <span className="flex items-center gap-2">
          <span className="size-7 rounded-md bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-[var(--adm-accent)] flex items-center justify-center shrink-0">
            <FiSearch className="size-3.5" />
          </span>
          <span>Kết quả tìm kiếm</span>
        </span>
      }
      subtitle={
        trimmedQuery ? (
          <span>
            Từ khóa:{" "}
            <span className="text-[var(--adm-accent)] font-semibold adm-mono">
              "{query}"
            </span>
          </span>
        ) : (
          "Tìm kiếm nhanh sản phẩm, đơn hàng và khách hàng bằng Ctrl+K"
        )
      }
      badge={
        <span className="px-2 py-0.5 rounded bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[10px] adm-mono text-[var(--adm-text-2)]">
          {totalCount} kết quả
        </span>
      }
      filters={
        <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] overflow-x-auto max-w-full">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 h-7 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] border border-[var(--adm-border)] shadow-xs"
                    : "text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] border border-transparent"
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] adm-mono px-1 rounded bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      }
    >
      {isError ? (
        <ErrorState
          title={t("search.errorTitle")}
          retryText={t("aiInsights.retry")}
          onRetry={() => refetch()}
        />
      ) : loading ? (
        <AdminTableSkeleton rows={5} cols={5} />
      ) : totalCount === 0 ? (
        <div className="adm-panel p-8">
          <EmptyState
            icon={FiX}
            title="Rất tiếc, không có kết quả nào!"
            description="Vui lòng thử tìm kiếm với từ khóa khác hoặc kiểm tra lại chính tả."
            actionLabel="Quay lại Dashboard"
            onAction={() => navigate("/admin/dashboard")}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {showProducts && prodCount > 0 && (
            <section className="adm-panel overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-text-1)]">
                  <FiPackage className="size-3.5 text-[var(--adm-accent)]" />
                  Sản phẩm
                </span>
                <span className="text-[10px] adm-mono text-[var(--adm-text-3)]">{prodCount}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-[var(--adm-border)]">
                {results.products.map((p) => (
                  <div
                    key={p.id}
                    className="bg-[var(--adm-surface-1)] hover:bg-[var(--adm-surface-2)]/70 p-3.5 flex gap-3 min-w-0 transition-colors"
                  >
                    <MediaThumb
                      src={getProductImage(p)}
                      alt={p.name || "Sản phẩm"}
                      variant="table"
                      fallbackType="product"
                      className="size-11 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-[var(--adm-text-1)] line-clamp-1">
                        {p.name}
                      </h4>
                      <p className="text-[10px] adm-mono text-[var(--adm-text-3)] mt-0.5">
                        SKU: {p.sku || "N/A"}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs font-semibold adm-mono text-[var(--adm-emerald)]">
                          {priceFormatter.format(p.basePrice || 0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/product/edit/${p.id}`)}
                          className="size-7 inline-flex items-center justify-center rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-2)] hover:text-white border border-[var(--adm-border)] transition-colors cursor-pointer"
                        >
                          <FiEdit2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {showOrders && orderCount > 0 && (
            <section className="adm-panel overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-text-1)]">
                  <FiShoppingBag className="size-3.5 text-[var(--adm-emerald)]" />
                  Đơn hàng
                </span>
                <span className="text-[10px] adm-mono text-[var(--adm-text-3)]">{orderCount}</span>
              </div>
              <div className="overflow-x-auto adm-scrollbar">
                <table className="w-full text-left min-w-[600px]">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/30">
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Mã đơn</th>
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Khách hàng</th>
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">Ngày đặt</th>
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">Tổng tiền</th>
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-center">Trạng thái</th>
                      <th className="px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">Xem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {results.orders.map((o) => (
                      <tr
                        key={o.id}
                        onClick={() => navigate(`/admin/orders?search=${o.orderCode}`)}
                        className="hover:bg-[var(--adm-surface-2)]/60 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-2.5 text-xs font-semibold adm-mono text-[var(--adm-text-1)]">
                          #{o.orderCode}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[var(--adm-text-2)]">
                          {o.user?.username || "Ẩn danh"}
                        </td>
                        <td className="px-4 py-2.5 text-[11px] adm-mono text-[var(--adm-text-3)]">
                          {o.createdAt ? new Date(o.createdAt).toLocaleDateString("vi-VN") : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-xs font-semibold adm-mono text-[var(--adm-text-1)] text-right">
                          {priceFormatter.format(o.totalPrice || 0)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              o.status === "delivered"
                                ? "bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)]"
                                : "bg-[var(--adm-amber-soft)] text-[var(--adm-amber)]"
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="inline-flex size-7 items-center justify-center rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)]">
                            <FiEye className="size-3.5" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {showUsers && userCount > 0 && (
            <section className="adm-panel overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-text-1)]">
                  <FiUsers className="size-3.5 text-[var(--adm-rose)]" />
                  Khách hàng
                </span>
                <span className="text-[10px] adm-mono text-[var(--adm-text-3)]">{userCount}</span>
              </div>
              <div className="divide-y divide-[var(--adm-border)]">
                {results.users.map((u) => (
                  <div
                    key={u.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--adm-surface-2)]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-8 rounded-md bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] flex items-center justify-center text-xs font-bold shrink-0">
                        {u.username?.charAt(0).toUpperCase() || "U"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--adm-text-1)] truncate">
                          {u.username}
                        </p>
                        <p className="text-[11px] adm-mono text-[var(--adm-text-3)] truncate">
                          {u.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/users?editId=${u.id}`)}
                      className="h-7 px-2.5 rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-2)] hover:text-white border border-[var(--adm-border)] text-[11px] font-medium transition-colors cursor-pointer shrink-0"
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
