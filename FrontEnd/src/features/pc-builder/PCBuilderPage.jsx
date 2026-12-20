import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  Zap,
  CircuitBoard,
  Plus,
  Trash2,
  Share2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Search,
  X,
  ExternalLink,
  ShoppingCart,
} from "lucide-react";
import { getAllProductApi, getProductByIdApi } from "../../api/productApi";
import { addCart } from "../../api/cartApi";
import SafeImage from "../../components/ui/SafeImage";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";

const BUILD_SLOTS = [
  { id: "cpu", label: "CPU — Vi xử lý", keyword: "cpu", estWatts: 105, icon: Cpu },
  { id: "mainboard", label: "Mainboard — Bo mạch chủ", keyword: "main", estWatts: 50, icon: CircuitBoard },
  { id: "ram", label: "RAM — Bộ nhớ trong", keyword: "ram", estWatts: 15, icon: MemoryStick },
  { id: "gpu", label: "GPU — Card đồ họa", keyword: "vga", estWatts: 220, icon: Monitor },
  { id: "ssd", label: "SSD — Ổ cứng", keyword: "ssd", estWatts: 10, icon: HardDrive },
  { id: "psu", label: "PSU — Nguồn máy tính", keyword: "psu", estWatts: 0, icon: Zap },
];

const getProductThumb = (product) =>
  product?.images?.find((i) => i.isPrimary)?.imageUrl ||
  product?.images?.[0]?.imageUrl ||
  product?.image ||
  "";

const PCBuilderPage = () => {
  const { t } = useTranslation("features");
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const [selected, setSelected] = useState({});
  const [pickerSlot, setPickerSlot] = useState(null);
  const [search, setSearch] = useState("");
  const [showAllInPicker, setShowAllInPicker] = useState(false);
  const [addingAll, setAddingAll] = useState(false);

  const resolveVariantId = async (product) => {
    if (!product?.hasVariants) return undefined;
    const localVariants = Array.isArray(product.variants) ? product.variants : [];
    const pick = (list) =>
      list.find((v) => v?.isActive !== false && Number(v?.stock ?? 0) > 0)?.id ??
      list[0]?.id;
    const localId = pick(localVariants);
    if (localId) return localId;
    try {
      const detail = await getProductByIdApi(product.id);
      const data = detail?.data ?? detail;
      const fetchedVariants = Array.isArray(data?.variants) ? data.variants : [];
      return pick(fetchedVariants);
    } catch {
      return undefined;
    }
  };

  const handleAddAllToCart = async () => {
    const pickedItems = Object.values(selected).filter(Boolean);
    if (pickedItems.length === 0) return;
    if (!user?.id) {
      showErrorToast("Vui lòng đăng nhập để thêm cấu hình vào giỏ hàng.");
      navigate("/login");
      return;
    }
    setAddingAll(true);
    try {
      const results = await Promise.allSettled(
        pickedItems.map(async (product) => {
          const variantId = await resolveVariantId(product);
          return addCart({
            productId: product.id,
            variantId: variantId ?? null,
            quantity: 1,
          });
        }),
      );
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failedNames = pickedItems
        .filter((_, idx) => results[idx].status === "rejected")
        .map((p) => p.name);

      if (succeeded > 0 && failedNames.length === 0) {
        showSuccessToast(`Đã thêm ${succeeded} sản phẩm vào giỏ hàng!`);
        navigate("/cart");
      } else if (succeeded > 0) {
        showErrorToast(
          `Đã thêm ${succeeded}/${pickedItems.length} sản phẩm. Không thêm được: ${failedNames.join(", ")} (hết hàng hoặc cần chọn phiên bản ở trang chi tiết).`,
        );
      } else {
        showErrorToast(
          "Không thể thêm các sản phẩm đã chọn vào giỏ (hết hàng hoặc cần chọn phiên bản ở trang chi tiết sản phẩm).",
        );
      }
    } finally {
      setAddingAll(false);
    }
  };

  const { data: catalog = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["pc-builder-catalog"],
    queryFn: async () => {
      const res = await getAllProductApi(1, 120);
      const payload = res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.products)) return payload.products;
      if (Array.isArray(payload?.items)) return payload.items;
      return [];
    },
  });

  const { filteredProducts, usedSlotFallback } = useMemo(() => {
    let base = catalog;
    let fallback = false;
    if (pickerSlot?.keyword && !showAllInPicker && !search.trim()) {
      const kw = pickerSlot.keyword.toLowerCase();
      const matched = catalog.filter((p) => {
        const name = String(p?.name || "").toLowerCase();
        const cat = String(p?.category?.name || "").toLowerCase();
        const slug = String(p?.category?.slug || "").toLowerCase();
        return name.includes(kw) || cat.includes(kw) || slug.includes(kw);
      });
      if (matched.length > 0) {
        base = matched;
      } else {
        fallback = true;
        base = [];
      }
    }
    const q = search.trim().toLowerCase();
    const list = !q
      ? base
      : base.filter(
          (p) =>
            String(p?.name || "").toLowerCase().includes(q) ||
            String(p?.brand?.name || "").toLowerCase().includes(q) ||
            String(p?.category?.name || "").toLowerCase().includes(q),
        );
    return { filteredProducts: list, usedSlotFallback: fallback };
  }, [catalog, pickerSlot, showAllInPicker, search]);

  const totalPrice = useMemo(
    () =>
      Object.values(selected).reduce(
        (sum, product) => sum + (product ? calculateFinalPrice(product) : 0),
        0,
      ),
    [selected],
  );

  const estimatedWattage = useMemo(() => {
    const base = BUILD_SLOTS.reduce(
      (sum, slot) => (selected[slot.id] ? sum + slot.estWatts : sum),
      0,
    );
    return base > 0 ? base + 50 : 0; // headroom
  }, [selected]);

  const recommendedPsu = useMemo(() => {
    if (estimatedWattage === 0) return 0;
    return Math.ceil((estimatedWattage * 1.25) / 50) * 50;
  }, [estimatedWattage]);

  const chosenCount = Object.values(selected).filter(Boolean).length;
  const hasPowerCheckIssue = chosenCount > 0 && !selected.psu;

  const handleSelectProduct = (slotId, product) => {
    setSelected((prev) => ({ ...prev, [slotId]: product }));
    setPickerSlot(null);
    setSearch("");
  };

  const handleRemove = (slotId) => {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const handleCopySummary = async () => {
    const lines = [
      "Cấu hình Build PC — TienTech Shop",
      ...BUILD_SLOTS.map((slot) => {
        const p = selected[slot.id];
        return `- ${slot.label}: ${p ? `${p.name} (${formatCurrency(calculateFinalPrice(p))})` : "Chưa chọn"}`;
      }),
      `Tổng dự kiến: ${formatCurrency(totalPrice)}`,
      `Công suất ước tính: ~${estimatedWattage}W (Khuyến nghị nguồn từ ${recommendedPsu}W)`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showSuccessToast("Đã sao chép cấu hình để chia sẻ!");
    } catch {
      showErrorToast("Không thể sao chép cấu hình.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider">
            <Cpu className="size-3.5" />
            PC & Combo Builder
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Xây dựng cấu hình PC & Combo thông minh
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Chọn từng linh kiện hoặc thiết bị, tự động ước tính công suất nguồn và tổng chi phí.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelected({})}
            disabled={chosenCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="size-4" />
            Làm mới
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            disabled={chosenCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
          >
            <Share2 className="size-4" />
            Sao chép cấu hình
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Slots */}
        <div className="lg:col-span-2 space-y-3">
          {BUILD_SLOTS.map((slot) => {
            const Icon = slot.icon;
            const picked = selected[slot.id];
            const thumb = picked ? getProductThumb(picked) : "";
            return (
              <div
                key={slot.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="size-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                    {thumb ? (
                      <img src={thumb} alt={picked.name} className="w-full h-full object-contain p-1" />
                    ) : (
                      <Icon className="size-5 text-slate-500 dark:text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {slot.label}
                    </p>
                    {picked ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {picked.name}
                        </p>
                        <Link
                          to={`/product-detail/${picked.slug || picked.id}`}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                          title="Xem chi tiết"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400 dark:text-slate-500">Chưa chọn thiết bị</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 justify-end">
                  {picked && (
                    <span className="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                      {formatCurrency(calculateFinalPrice(picked))}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPickerSlot(slot);
                      setSearch("");
                      setShowAllInPicker(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    {picked ? "Đổi" : "Chọn"}
                  </button>
                  {picked && (
                    <button
                      type="button"
                      onClick={() => handleRemove(slot.id)}
                      aria-label={`Xóa ${slot.label}`}
                      className="p-2 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <aside className="lg:sticky lg:top-24 h-fit rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tóm tắt cấu hình</h2>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Số hạng mục đã chọn</span>
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                {chosenCount} / {BUILD_SLOTS.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Công suất ước tính</span>
              <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {estimatedWattage > 0 ? `~${estimatedWattage}W` : "0W"}
              </span>
            </div>
            {recommendedPsu > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Nguồn khuyến nghị</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  Từ {recommendedPsu}W
                </span>
              </div>
            )}
          </div>

          {chosenCount > 0 && (
            <div
              className={`p-3.5 rounded-xl text-xs flex items-start gap-2.5 ${
                hasPowerCheckIssue
                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
              }`}
            >
              {hasPowerCheckIssue ? (
                <>
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span>Gợi ý: Bạn chưa chọn PSU (Nguồn). Nên chọn nguồn tối thiểu {recommendedPsu}W.</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                  <span>Cấu hình đã có nguồn điện. Vui lòng đối chiếu socket CPU & Mainboard trước khi đặt.</span>
                </>
              )}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Tổng chi phí dự kiến</p>
            <p className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums">
              {formatCurrency(totalPrice)}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={chosenCount === 0 || addingAll}
              onClick={handleAddAllToCart}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
            >
              <ShoppingCart className="size-4" />
              {addingAll ? "Đang thêm..." : "Thêm tất cả vào giỏ"}
            </button>
            <Link
              to="/compare"
              className="w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              So sánh sản phẩm
            </Link>
            <Link
              to="/contact"
              className="w-full text-center py-2.5 px-4 rounded-xl text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90"
            >
              Nhờ kỹ thuật viên tư vấn
            </Link>
          </div>
        </aside>
      </div>

      {/* Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Chọn {pickerSlot.label}
                </h3>
                <p className="text-xs text-slate-500">Chọn từ danh mục sản phẩm hiện có của TienTech</p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-2">
              <div className="relative">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên sản phẩm, thương hiệu..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showAllInPicker}
                  onChange={(e) => setShowAllInPicker(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Hiển thị tất cả sản phẩm (bỏ lọc theo nhóm linh kiện)
              </label>
              {usedSlotFallback && !showAllInPicker && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                  Kho hiện chưa có linh kiện nhóm <strong>{pickerSlot.keyword.toUpperCase()}</strong>. Hãy tick “Hiển thị tất cả sản phẩm” nếu bạn muốn ghép combo thủ công từ sản phẩm khác.
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : isError ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-rose-500">Không thể tải danh sách linh kiện.</p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                  >
                    Thử lại
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {usedSlotFallback && !showAllInPicker
                      ? `Chưa có dữ liệu linh kiện nhóm ${pickerSlot.keyword.toUpperCase()} trong kho`
                      : "Không tìm thấy sản phẩm phù hợp."}
                  </p>
                  {usedSlotFallback && !showAllInPicker && (
                    <button
                      type="button"
                      onClick={() => setShowAllInPicker(true)}
                      className="mt-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Hiển thị tất cả sản phẩm để ghép combo
                    </button>
                  )}
                </div>
              ) : (
                filteredProducts.slice(0, 40).map((product) => {
                  const thumb = getProductThumb(product);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleSelectProduct(pickerSlot.id, product)}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-11 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 overflow-hidden">
                          {thumb && (
                            <SafeImage src={thumb} alt={product.name} className="w-full h-full object-contain p-1" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Còn hàng: {product.totalStock ?? 0}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400 shrink-0 tabular-nums">
                        {formatCurrency(calculateFinalPrice(product))}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PCBuilderPage;
