import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Zap, Clock, Flame, ShoppingBag, RefreshCw, ArrowRight } from "lucide-react";
import { getAllProductApi } from "../../api/productApi";
import SafeImage from "../../components/ui/SafeImage";
import { formatCurrency } from "../../utils/format";
import {
  isFlashSaleActive,
  calculateDiscountPercent,
  calculateOriginalPrice,
} from "../../utils/priceHelper";

const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

const CountdownBox = ({ value, label }) => (
  <div className="flex flex-col items-center min-w-[52px] px-2.5 py-2 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm">
    <span className="text-lg sm:text-xl font-black font-mono tabular-nums leading-none">
      {pad(value)}
    </span>
    <span className="text-[10px] uppercase tracking-wider opacity-75 mt-1">{label}</span>
  </div>
);

const FlashSaleCountdown = ({ nearestEndTime }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!nearestEndTime) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [nearestEndTime]);

  if (!nearestEndTime) {
    return (
      <div className="px-4 py-2.5 rounded-xl bg-white/15 backdrop-blur-sm text-sm font-semibold">
        Xem tất cả ưu đãi đang có
      </div>
    );
  }

  const remainingMs = Math.max(0, nearestEndTime - now);
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs / (1000 * 60)) % 60);
  const seconds = Math.floor((remainingMs / 1000) % 60);

  return (
    <div className="flex items-center gap-2">
      <CountdownBox value={hours} label="Giờ" />
      <span className="text-xl font-black">:</span>
      <CountdownBox value={minutes} label="Phút" />
      <span className="text-xl font-black">:</span>
      <CountdownBox value={seconds} label="Giây" />
    </div>
  );
};

const FlashSalePage = () => {
  const { t } = useTranslation("features");
  const [filterTab, setFilterTab] = useState("active");
  const snapshotNow = useMemo(() => Date.now(), []);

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
      } else if (p.flashSaleStart && new Date(p.flashSaleStart).getTime() > snapshotNow) {
        upcoming.push(p);
      }
    });
    return { activeList: active, upcomingList: upcoming };
  }, [allFlashProducts, snapshotNow]);

  const displayedProducts = useMemo(() => {
    if (filterTab === "active") return activeList;
    if (filterTab === "upcoming") return upcomingList;
    return allFlashProducts;
  }, [filterTab, activeList, upcomingList, allFlashProducts]);

  const nearestEndTime = useMemo(() => {
    const ends = activeList
      .map((p) => (p.flashSaleEnd ? new Date(p.flashSaleEnd).getTime() : 0))
      .filter((t) => t > snapshotNow);
    return ends.length > 0 ? Math.min(...ends) : null;
  }, [activeList, snapshotNow]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600 via-orange-500 to-amber-500 text-white p-6 sm:p-10 shadow-xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold uppercase tracking-wider">
              <Zap className="size-3.5" />
              Flash Sale • Deal Sốc Mỗi Ngày
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Săn Deal Công Nghệ Giá Sốc
            </h1>
            <p className="text-sm sm:text-base text-white/90">
              Số lượng có hạn, áp dụng trực tiếp trên giá gốc sản phẩm. Nhanh tay chốt đơn trước khi đồng hồ về 0.
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/90">
              <Clock className="size-3.5" />
              {nearestEndTime ? "Kết thúc sau" : "Khung giờ tiếp theo"}
            </span>
            <FlashSaleCountdown nearestEndTime={nearestEndTime} />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "active", label: `Đang diễn ra (${activeList.length})` },
            { id: "upcoming", label: `Sắp mở bán (${upcomingList.length})` },
            { id: "all", label: `Tất cả Deal (${allFlashProducts.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                filterTab === tab.id
                  ? "bg-rose-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className="size-4" />
          Làm mới
        </button>
      </div>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-sm text-rose-500 font-medium">Không thể tải danh sách Flash Sale.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <Flame className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
          <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
            Hiện chưa có sản phẩm nào trong mục này
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Hãy quay lại sau hoặc khám phá toàn bộ danh mục sản phẩm đang giảm giá.
          </p>
          <Link
            to="/product-list"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            Xem tất cả sản phẩm
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
                className="group flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-rose-400 dark:hover:border-rose-500/60 hover:shadow-lg transition-all"
              >
                <div className="relative aspect-square bg-slate-50 dark:bg-slate-800/60 overflow-hidden">
                  {thumb ? (
                    <SafeImage
                      src={thumb}
                      alt={product.name}
                      className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <ShoppingBag className="size-10" />
                    </div>
                  )}
                  {discountPct > 0 && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-black shadow-sm">
                      -{discountPct}%
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 min-h-[2.5rem]">
                      {product.name}
                    </h3>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-lg font-black text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatCurrency(salePrice)}
                      </span>
                      {original > salePrice && (
                        <span className="text-xs line-through text-slate-400 tabular-nums">
                          {formatCurrency(original)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="relative h-5 rounded-full bg-rose-100 dark:bg-rose-950/60 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-orange-500 rounded-full transition-all"
                        style={{ width: `${Math.max(10, soldPct)}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-slate-900 dark:text-white">
                        {stock <= 0 ? "Đã hết suất" : `Đã bán ${sold} • Còn ${stock}`}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FlashSalePage;
