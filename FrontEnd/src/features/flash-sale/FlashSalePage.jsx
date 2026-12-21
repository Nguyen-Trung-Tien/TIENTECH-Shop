import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  Zap,
  Clock,
  Flame,
  ShoppingBag,
  RefreshCw,
  ArrowRight,
  ArrowUpDown,
} from "lucide-react";
import { getAllProductApi } from "../../api/productApi";
import SafeImage from "../../components/ui/SafeImage";
import { formatCurrency } from "../../utils/format";
import {
  isFlashSaleActive,
  calculateDiscountPercent,
  calculateOriginalPrice,
} from "../../utils/priceHelper";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";

const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

const CountdownBox = ({ value, label }) => (
  <div className="flex flex-col items-center min-w-[46px] px-2 py-1.5 rounded-lg bg-[var(--text-primary)] text-[var(--surface-0)]">
    <span className="text-base sm:text-lg font-extrabold font-mono tabular-nums leading-none">
      {pad(value)}
    </span>
    <span className="text-[9px] uppercase tracking-wider opacity-75 mt-1 font-mono">
      {label}
    </span>
  </div>
);

const FlashSaleCountdown = ({ nearestEndTime }) => {
  const { t } = useTranslation("features");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!nearestEndTime) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [nearestEndTime]);

  if (!nearestEndTime) {
    return (
      <div className="px-3.5 py-2 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
        {t("flashSale.allDealsAvailable", "Xem tất cả ưu đãi đang có")}
      </div>
    );
  }

  const remainingMs = Math.max(0, nearestEndTime - now);
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs / (1000 * 60)) % 60);
  const seconds = Math.floor((remainingMs / 1000) % 60);

  return (
    <div className="inline-flex items-center gap-1.5 p-2 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)]">
      <CountdownBox value={hours} label={t("flashSale.hours", "Giờ")} />
      <span className="text-base font-bold text-rose-500 font-mono">:</span>
      <CountdownBox value={minutes} label={t("flashSale.minutes", "Phút")} />
      <span className="text-base font-bold text-rose-500 font-mono">:</span>
      <CountdownBox value={seconds} label={t("flashSale.seconds", "Giây")} />
    </div>
  );
};

const FlashSalePage = () => {
  const { t } = useTranslation("features");
  const [filterTab, setFilterTab] = useState("active");
  const [sortBy, setSortBy] = useState("default");
  const snapshotNow = useMemo(() => Date.now(), []);

  useDocumentMeta({
    title: t("flashSale.title", "Săn Deal Công Nghệ Giá Sốc"),
    description: t(
      "flashSale.subtitle",
      "Số lượng có hạn, áp dụng trực tiếp trên giá gốc sản phẩm.",
    ),
    canonicalPath: "/flash-sale",
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["flash-sale-products"],
    queryFn: async () => {
      const res = await getAllProductApi(1, 100, "", "", true);
      const payload = res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.products)) return payload.products;
      if (Array.isArray(payload?.items)) return payload.items;
      return [];
    },
  });

  const allFlashProducts = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    return list.filter((p) => Boolean(p?.isFlashSale));
  }, [data]);

  const { activeList, upcomingList } = useMemo(() => {
    const active = [];
    const upcoming = [];
    allFlashProducts.forEach((p) => {
      if (isFlashSaleActive(p)) {
        active.push(p);
      } else if (
        p.flashSaleStart &&
        new Date(p.flashSaleStart).getTime() > snapshotNow
      ) {
        upcoming.push(p);
      }
    });
    return { activeList: active, upcomingList: upcoming };
  }, [allFlashProducts, snapshotNow]);

  const displayedProducts = useMemo(() => {
    const base =
      filterTab === "active"
        ? activeList
        : filterTab === "upcoming"
          ? upcomingList
          : allFlashProducts;
    const list = [...base];

    if (sortBy === "discount_desc") {
      list.sort(
        (a, b) => calculateDiscountPercent(b) - calculateDiscountPercent(a),
      );
    } else if (sortBy === "price_asc") {
      list.sort(
        (a, b) =>
          Number(a.flashSalePrice || calculateOriginalPrice(a)) -
          Number(b.flashSalePrice || calculateOriginalPrice(b)),
      );
    } else if (sortBy === "price_desc") {
      list.sort(
        (a, b) =>
          Number(b.flashSalePrice || calculateOriginalPrice(b)) -
          Number(a.flashSalePrice || calculateOriginalPrice(a)),
      );
    }
    return list;
  }, [filterTab, sortBy, activeList, upcomingList, allFlashProducts]);

  const nearestEndTime = useMemo(() => {
    const ends = activeList
      .map((p) => (p.flashSaleEnd ? new Date(p.flashSaleEnd).getTime() : 0))
      .filter((ts) => ts > snapshotNow);
    return ends.length > 0 ? Math.min(...ends) : null;
  }, [activeList, snapshotNow]);

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-8">
      <div className="container-custom space-y-6">
        {/* Editorial Deal Header */}
        <section className="relative overflow-hidden rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.3] dark:opacity-[0.15]"
            style={{
              backgroundImage:
                "radial-gradient(var(--border-strong) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px] font-mono font-bold uppercase tracking-wider">
                <Zap className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t("flashSale.badgeLive")}</span>
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {t("flashSale.title")}
              </h1>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t(
                  "flashSale.subtitle",
                  "Số lượng có hạn, áp dụng trực tiếp trên giá gốc sản phẩm. Nhanh tay chốt đơn trước khi đồng hồ về 0.",
                )}
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Clock className="size-3.5 text-rose-500" aria-hidden="true" />
                <span>
                  {nearestEndTime
                    ? t("flashSale.endsIn", "Kết thúc sau")
                    : t("flashSale.nextSlot", "Khung giờ tiếp theo")}
                </span>
              </span>
              <FlashSaleCountdown nearestEndTime={nearestEndTime} />
            </div>
          </div>
        </section>

        {/* Filter & Sort Console */}
        <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "active", label: t("flashSale.tabActive", { count: activeList.length }) },
              { id: "upcoming", label: t("flashSale.tabUpcoming", { count: upcomingList.length }) },
              { id: "all", label: t("flashSale.tabAll", { count: allFlashProducts.length }) },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  filterTab === tab.id
                    ? "bg-[var(--text-primary)] text-[var(--surface-0)] border-[var(--text-primary)]"
                    : "bg-[var(--surface-0)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown
                className="size-3.5 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <select
                aria-label={t("flashSale.sortLabel", "Sắp xếp ưu đãi")}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <option value="default">
                  {t("flashSale.sortDefault", "Sắp xếp: Mặc định")}
                </option>
                <option value="discount_desc">
                  {t("flashSale.sortDiscount", "Giảm sâu nhất")}
                </option>
                <option value="price_asc">
                  {t("flashSale.sortPriceAsc", "Giá: Thấp đến cao")}
                </option>
                <option value="price_desc">
                  {t("flashSale.sortPriceDesc", "Giá: Cao đến thấp")}
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>{t("flashSale.refresh", "Làm mới")}</span>
            </button>
          </div>
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                className="h-80 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] animate-pulse"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="py-14 text-center rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3 px-4">
            <p className="text-sm text-rose-500 font-semibold">
              {t("flashSale.loadError", "Không thể tải danh sách Flash Sale.")}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--text-primary)] text-[var(--surface-0)] cursor-pointer"
            >
              {t("flashSale.retry", "Thử lại")}
            </button>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="py-14 text-center rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3 px-4">
            <Flame
              className="size-9 mx-auto text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <p className="text-base font-bold text-[var(--text-primary)]">
              {t("flashSale.emptyTitle", "Hiện chưa có sản phẩm nào trong mục này")}
            </p>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {t(
                "flashSale.emptyDesc",
                "Hãy quay lại sau hoặc khám phá toàn bộ danh mục sản phẩm đang giảm giá.",
              )}
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors"
            >
              <span>{t("flashSale.viewAllProducts", "Xem tất cả sản phẩm")}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {displayedProducts.map((product) => {
              const original = calculateOriginalPrice(product);
              const salePrice = Number(product.flashSalePrice || original);
              const discountPct = calculateDiscountPercent(product);
              const stock = Number(product.totalStock ?? 0);
              const sold = Number(product.sold ?? 0);
              const totalPool = Math.max(1, stock + sold);
              const soldPct = Math.min(100, Math.round((sold / totalPool) * 100));
              const thumb =
                product.images?.find((img) => img.isPrimary)?.imageUrl ||
                product.images?.[0]?.imageUrl ||
                product.image ||
                "";

              return (
                <Link
                  key={product.id}
                  to={`/product-detail/${product.slug || product.id}`}
                  className="group flex flex-col rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden hover:border-[var(--accent-primary)] transition-colors min-w-0"
                >
                  <div className="relative aspect-square bg-[var(--surface-0)] border-b border-[var(--border-subtle)] overflow-hidden">
                    {thumb ? (
                      <SafeImage
                        src={thumb}
                        alt={product.name}
                        className="w-full h-full object-contain p-4 mix-blend-multiply dark:mix-blend-normal group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                        <ShoppingBag className="size-10" aria-hidden="true" />
                      </div>
                    )}
                    {discountPct > 0 && (
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-mono font-bold tabular-nums">
                        -{discountPct}%
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-sm font-bold text-[var(--text-primary)] line-clamp-2 min-h-[2.5rem] break-words group-hover:text-[var(--accent-primary)] transition-colors">
                        {product.name}
                      </h3>
                      <div className="flex items-baseline gap-2 flex-wrap font-mono tabular-nums">
                        <span className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                          {formatCurrency(salePrice)}
                        </span>
                        {original > salePrice && (
                          <span className="text-xs line-through text-[var(--text-muted)]">
                            {formatCurrency(original)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full transition-all"
                          style={{ width: `${Math.max(10, soldPct)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                        <span>
                          {stock <= 0
                            ? t("flashSale.soldOut", "Đã hết suất")
                            : t("flashSale.soldCount", {
                                defaultValue: "Đã bán {{count}}",
                                count: sold,
                              })}
                        </span>
                        {stock > 0 && (
                          <span>
                            {t("flashSale.stockLeft", {
                              defaultValue: "Còn {{count}}",
                              count: stock,
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FlashSalePage;
