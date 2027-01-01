import React, { Suspense, lazy, useEffect, useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  Zap,
  CircuitBoard,
  Box,
  Fan,
  Plus,
  Trash2,
  Share2,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Search,
  ExternalLink,
  ShoppingCart,
} from "lucide-react";
import { Modal } from "../../components/ui";
import { getAllProductApi, getProductByIdApi } from "../../api/productApi";
import { addCart } from "../../api/cartApi";
import { addCartItem, addGuestCartItem } from "../../redux/cartSlice";
import SafeImage from "../../components/ui/SafeImage";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import { useDocumentMeta } from "../shared/hooks/useDocumentMeta";
import { useAdaptive3D } from "../../hooks/useAdaptive3D";
import { useOptionalTheme } from "../../context/useTheme";
import { TACTILE_PRESS } from "../../styles/motion";

const PCChassis3DCanvas = lazy(() =>
  import("../../components/three/PCChassis3DCanvas"),
);

const DRAFT_STORAGE_KEY = "tientech_pc_builder_draft_v1";

const BUILD_SLOTS = [
  { id: "cpu", labelKey: "pcBuilder.slots.cpu", keyword: "cpu", estWatts: 105, icon: Cpu },
  { id: "mainboard", labelKey: "pcBuilder.slots.mainboard", keyword: "main", estWatts: 50, icon: CircuitBoard },
  { id: "ram", labelKey: "pcBuilder.slots.ram", keyword: "ram", estWatts: 15, icon: MemoryStick },
  { id: "gpu", labelKey: "pcBuilder.slots.gpu", keyword: "vga", estWatts: 220, icon: Monitor },
  { id: "ssd", labelKey: "pcBuilder.slots.ssd", keyword: "ssd", estWatts: 10, icon: HardDrive },
  { id: "psu", labelKey: "pcBuilder.slots.psu", keyword: "psu", estWatts: 0, icon: Zap },
  { id: "case", labelKey: "pcBuilder.slots.case", fallbackLabel: "Case", keyword: "case", estWatts: 0, icon: Box },
  { id: "cooler", labelKey: "pcBuilder.slots.cooler", fallbackLabel: "Cooler", keyword: "tan nhiet", estWatts: 15, icon: Fan },
];

const getProductThumb = (product) =>
  product?.images?.find((i) => i.isPrimary)?.imageUrl ||
  product?.images?.[0]?.imageUrl ||
  product?.image ||
  "";

const readDraft = () => {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const PCBuilderPage = () => {
  const { t } = useTranslation("features");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { theme } = useOptionalTheme();
  const { allowWebGL } = useAdaptive3D();
  const user = useSelector((state) => state.user.user);
  const [selected, setSelected] = useState(() => readDraft());
  const [pickerSlot, setPickerSlot] = useState(null);
  const [search, setSearch] = useState("");
  const [showAllInPicker, setShowAllInPicker] = useState(false);
  const [addingAll, setAddingAll] = useState(false);

  useDocumentMeta({
    title: t("pcBuilder.title", "Xây dựng cấu hình PC & Combo thông minh"),
    description: t(
      "pcBuilder.subtitle",
      "Chọn từng linh kiện hoặc thiết bị, tự động ước tính công suất nguồn và tổng chi phí.",
    ),
    canonicalPath: "/pc-builder",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const hasItems = Object.values(selected).some(Boolean);
      if (hasItems) {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(selected));
      } else {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [selected]);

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
    setAddingAll(true);
    try {
      if (!user?.id) {
        pickedItems.forEach((product) => {
          const defaultVariant =
            product?.hasVariants && Array.isArray(product.variants)
              ? product.variants.find(
                  (v) => v?.isActive !== false && Number(v?.stock ?? 0) > 0,
                ) || product.variants[0] || null
              : null;
          dispatch(
            addGuestCartItem({
              product,
              variant: defaultVariant,
              quantity: 1,
            }),
          );
        });
        showSuccessToast(t("pcBuilder.addedAllSuccess", { count: pickedItems.length }));
        navigate("/cart");
        return;
      }

      const results = await Promise.allSettled(
        pickedItems.map(async (product) => {
          const variantId = await resolveVariantId(product);
          const res = await addCart({
            productId: product.id,
            variantId: variantId ?? null,
            quantity: 1,
          });
          if (res?.data) {
            dispatch(
              addCartItem({
                id: res.data.id,
                productId: res.data.productId,
                variantId: res.data.variantId,
                product: res.data.product || product,
                variant: res.data.variant || null,
                quantity: res.data.quantity || 1,
                finalPrice: res.data.finalPrice,
              }),
            );
          }
          return res;
        }),
      );
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      const succeeded = results.filter((r) => r.status === "fulfilled").length;
      const failedNames = pickedItems
        .filter((_, idx) => results[idx].status === "rejected")
        .map((p) => p.name);

      if (succeeded > 0 && failedNames.length === 0) {
        showSuccessToast(t("pcBuilder.addedAllSuccess", { count: succeeded }));
        navigate("/cart");
      } else if (succeeded > 0) {
        showErrorToast(
          t("pcBuilder.addedPartial", {
            succeeded,
            total: pickedItems.length,
            failed: failedNames.join(", "),
          }),
        );
      } else {
        showErrorToast(t("pcBuilder.addAllFailed"));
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
    return base > 0 ? base + 50 : 0;
  }, [selected]);

  const recommendedPsu = useMemo(() => {
    if (estimatedWattage === 0) return 0;
    return Math.ceil((estimatedWattage * 1.25) / 50) * 50;
  }, [estimatedWattage]);

  const chosenCount = Object.values(selected).filter(Boolean).length;
  const completionPct = Math.round((chosenCount / BUILD_SLOTS.length) * 100);
  const psuLoadPct =
    recommendedPsu > 0
      ? Math.min(100, Math.round((estimatedWattage / recommendedPsu) * 100))
      : 0;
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

  const handleReset = () => {
    setSelected({});
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      t("pcBuilder.summaryHeader"),
      ...BUILD_SLOTS.map((slot) => {
        const p = selected[slot.id];
        return `- ${t(slot.labelKey)}: ${p ? `${p.name} (${formatCurrency(calculateFinalPrice(p))})` : t("pcBuilder.notSelected")}`;
      }),
      t("pcBuilder.summaryTotal", { price: formatCurrency(totalPrice) }),
      t("pcBuilder.summaryPower", { watts: estimatedWattage, psu: recommendedPsu }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showSuccessToast(t("pcBuilder.copySuccess"));
    } catch {
      showErrorToast(t("pcBuilder.copyError"));
    }
  };

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-8">
      <div className="container-custom space-y-6">
        {/* Editorial Header */}
        <section className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60 text-[var(--accent-primary)] text-[11px] font-mono font-bold uppercase tracking-wider">
              <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
              <span>PC BUILDER STUDIO</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {t("pcBuilder.title")}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {t("pcBuilder.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={chosenCount === 0}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{t("pcBuilder.refreshBtn")}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              disabled={chosenCount === 0}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              <span>{t("pcBuilder.copyBtn")}</span>
            </button>
          </div>
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Slots */}
          <div className="lg:col-span-8 space-y-2.5 min-w-0">
            {BUILD_SLOTS.map((slot, idx) => {
              const Icon = slot.icon;
              const picked = selected[slot.id];
              const thumb = picked ? getProductThumb(picked) : "";
              return (
                <div
                  key={slot.id}
                  className={`p-4 rounded-xl bg-[var(--surface-1)] border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    picked
                      ? "border-[var(--accent-primary)]/40"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="size-12 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 overflow-hidden">
                      {thumb ? (
                        <SafeImage
                          src={thumb}
                          alt={picked.name}
                          className="w-full h-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal"
                        />
                      ) : (
                        <Icon
                          className="size-5 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-[var(--text-muted)]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] truncate">
                          {t(slot.labelKey)}
                        </p>
                      </div>
                      {picked ? (
                        <div className="flex items-center gap-2 mt-0.5 min-w-0">
                          <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                            {picked.name}
                          </p>
                          <Link
                            to={`/product-detail/${picked.slug || picked.id}`}
                            className="text-[var(--accent-primary)] hover:underline shrink-0"
                            title={t("pcBuilder.viewDetailTitle")}
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {t("pcBuilder.noDevicePicked")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 justify-end">
                    {picked && (
                      <span className="text-sm font-bold font-mono tabular-nums text-[var(--accent-primary)]">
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
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-[var(--text-primary)] text-[var(--surface-0)] hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>{picked ? t("pcBuilder.changeBtn") : t("pcBuilder.pickBtn")}</span>
                    </button>
                    {picked && (
                      <button
                        type="button"
                        onClick={() => handleRemove(slot.id)}
                        aria-label={t("pcBuilder.removeSlotAria", { label: t(slot.labelKey) })}
                        className="size-8 rounded-lg inline-flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 h-fit rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                {t("pcBuilder.summaryTitle")}
              </h2>
              <span className="text-[11px] font-mono font-bold tabular-nums px-2 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--text-primary)]">
                {chosenCount}/{BUILD_SLOTS.length}
              </span>
            </div>

            {/* Interactive 3D PC Chassis Preview (Lazy-loaded WebGL) */}
            {allowWebGL && (
              <Suspense
                fallback={
                  <div className="w-full h-[230px] sm:h-[260px] rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] animate-pulse" />
                }
              >
                <PCChassis3DCanvas
                  selected={selected}
                  estimatedWattage={estimatedWattage}
                  theme={theme}
                  resetLabel={t("pcBuilder.resetView3d", "Đặt lại góc nhìn 3D")}
                  autoOrbitLabel={t("pcBuilder.autoOrbit3d", "Tự xoay 360°")}
                  dragHint={t("pcBuilder.dragHint3d", "Kéo để xoay Case PC 360°")}
                />
              </Suspense>
            )}

            {/* Completion Bar (GPU-composited scaleX) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">
                  {t("pcBuilder.completionLabel", "Tiến độ hoàn thiện")}
                </span>
                <span className="font-mono font-bold tabular-nums text-[var(--text-primary)]">
                  {completionPct}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className="h-full w-full origin-left bg-[var(--accent-primary)] rounded-full transition-transform duration-300"
                  style={{ transform: `scaleX(${completionPct / 100})` }}
                />
              </div>
            </div>

            {/* PSU Wattage Meter */}
            <div className="p-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">{t("pcBuilder.estimatedPower")}</span>
                <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {estimatedWattage > 0 ? `~${estimatedWattage}W` : "0W"}
                </span>
              </div>
              {recommendedPsu > 0 && (
                <>
                  <div className="h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
                    <div
                      className="h-full w-full origin-left bg-amber-500 rounded-full transition-transform duration-300"
                      style={{ transform: `scaleX(${psuLoadPct / 100})` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                    <span>{t("pcBuilder.recommendedPsu")}</span>
                    <span className="font-bold text-[var(--text-primary)]">
                      {t("pcBuilder.fromWatts", { watts: recommendedPsu })}
                    </span>
                  </div>
                </>
              )}
            </div>

            {chosenCount > 0 && (
              <div
                className={`p-3 rounded-lg text-xs flex items-start gap-2.5 ${
                  hasPowerCheckIssue
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                }`}
              >
                {hasPowerCheckIssue ? (
                  <>
                    <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {t("pcBuilder.powerHintNoPsu", { watts: recommendedPsu })}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {t("pcBuilder.powerHintOk")}
                    </span>
                  </>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">
                {t("pcBuilder.totalCostLabel")}
              </p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                {formatCurrency(totalPrice)}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Motion.button
                type="button"
                {...TACTILE_PRESS}
                disabled={chosenCount === 0 || addingAll}
                onClick={handleAddAllToCart}
                className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-xs sm:text-sm font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                <span>{addingAll ? t("pcBuilder.addingAll") : t("pcBuilder.addAllToCart")}</span>
              </Motion.button>
              <Link
                to="/compare"
                className="w-full text-center h-9 inline-flex items-center justify-center px-4 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
              >
                {t("pcBuilder.compareBtn")}
              </Link>
              <Link
                to="/contact"
                className="w-full text-center h-9 inline-flex items-center justify-center px-4 rounded-lg text-xs font-semibold bg-[var(--text-primary)] text-[var(--surface-0)] hover:opacity-90 transition-opacity"
              >
                {t("pcBuilder.consultBtn")}
              </Link>
            </div>
          </aside>
        </div>

        {/* Picker Modal */}
        <Modal
          isOpen={Boolean(pickerSlot)}
          onClose={() => setPickerSlot(null)}
          title={pickerSlot ? t("pcBuilder.pickerTitle", { label: t(pickerSlot.labelKey) }) : ""}
          subtitle={t("pcBuilder.pickerSubtitle")}
          size="2xl"
          bodyClassName="!p-0 flex flex-col"
        >
          {pickerSlot && (
            <>
              <div className="p-4 border-b border-[var(--border-subtle)] space-y-2 shrink-0">
                <div className="relative">
                  <Search
                    className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("pcBuilder.pickerSearchPlaceholder")}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)]"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showAllInPicker}
                    onChange={(e) => setShowAllInPicker(e.target.checked)}
                    className="rounded border-[var(--border-strong)]"
                  />
                  {t("pcBuilder.pickerShowAll")}
                </label>
                {usedSlotFallback && !showAllInPicker && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                    {t("pcBuilder.pickerFallbackHint", { keyword: pickerSlot.keyword.toUpperCase() })}
                  </p>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {isLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-16 rounded-lg bg-[var(--surface-2)] animate-pulse"
                      />
                    ))}
                  </div>
                ) : isError ? (
                  <div className="py-10 text-center space-y-3">
                    <p className="text-sm text-rose-500">
                      {t("pcBuilder.pickerLoadError")}
                    </p>
                    <button
                      type="button"
                      onClick={() => refetch()}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white cursor-pointer"
                    >
                      {t("pcBuilder.pickerRetry")}
                    </button>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {usedSlotFallback && !showAllInPicker
                        ? t("pcBuilder.pickerNoCategoryItems", { keyword: pickerSlot.keyword.toUpperCase() })
                        : t("pcBuilder.pickerNoResults")}
                    </p>
                    {usedSlotFallback && !showAllInPicker && (
                      <button
                        type="button"
                        onClick={() => setShowAllInPicker(true)}
                        className="mt-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        {t("pcBuilder.pickerShowAllBtn")}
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
                        className="w-full text-left p-3 rounded-lg border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-subtle)]/40 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="size-11 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] shrink-0 overflow-hidden">
                            {thumb && (
                              <SafeImage
                                src={thumb}
                                alt={product.name}
                                className="w-full h-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {product.name}
                            </p>
                            <p className="text-xs font-mono text-[var(--text-muted)]">
                              {t("pcBuilder.inStockCount", { count: product.totalStock ?? 0 })}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold font-mono text-[var(--accent-primary)] shrink-0 tabular-nums">
                          {formatCurrency(calculateFinalPrice(product))}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default PCBuilderPage;
