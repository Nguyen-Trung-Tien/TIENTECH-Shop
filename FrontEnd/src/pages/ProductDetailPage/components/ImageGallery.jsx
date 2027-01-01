import { useTranslation } from "react-i18next";
import { Maximize2 as FiMaximize2, X as FiX, ChevronLeft as FiChevronLeft, ChevronRight as FiChevronRight, Shield as FiShield, Package as FiPackage, CheckCircle2 as FiCheckCircle, Zap as FiZap, ZoomIn, Box } from "lucide-react";
import React, { useState, useCallback } from "react";
import { Dialog as RadixDialog } from "radix-ui";
import { m as Motion, AnimatePresence } from "framer-motion";
import { DEFAULT_PRODUCT_IMAGE, handleImageError } from "../../../utils/imageHelper";
import Tilt3DCard from "../../../components/ui/Tilt3DCard";
import { IMAGE_CROSSFADE_VARIANTS, MODAL_VARIANTS } from "../../../styles/motion";

const ImageGallery = ({
  mainImage,
  setMainImage,
  displayImages,
  discountPercent,
  productName,
}) => {
  const { t } = useTranslation("catalog");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [magnifierOn, setMagnifierOn] = useState(false);
  const [lensPos, setLensPos] = useState({ x: 50, y: 50, active: false });

  const handleStagePointerMove = useCallback(
    (e) => {
      if (!magnifierOn) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
      setLensPos({ x, y, active: true });
    },
    [magnifierOn],
  );

  const handleStagePointerLeave = useCallback(() => {
    setLensPos((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, []);

  const currentIndex =
    displayImages?.findIndex((img) => img.imageUrl === mainImage) ?? 0;

  const handlePrevImage = (e) => {
    e.stopPropagation();
    if (!displayImages || displayImages.length === 0) return;
    const prevIdx =
      (currentIndex - 1 + displayImages.length) % displayImages.length;
    setMainImage(displayImages[prevIdx].imageUrl);
  };

  const handleNextImage = (e) => {
    e.stopPropagation();
    if (!displayImages || displayImages.length === 0) return;
    const nextIdx = (currentIndex + 1) % displayImages.length;
    setMainImage(displayImages[nextIdx].imageUrl);
  };

  return (
    <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
      {/* Main Preview Container - 3D Depth Stage + Crossfade + Optional Magnifier */}
      <Tilt3DCard
        maxTilt={5.5}
        glareOpacity={0.12}
        disabled={magnifierOn}
        className="rounded-[var(--radius-md)]"
      >
        <div
          onPointerMove={handleStagePointerMove}
          onPointerLeave={handleStagePointerLeave}
          className="relative h-[260px] sm:h-[320px] lg:h-[360px] rounded-[var(--radius-md)] overflow-hidden bg-[var(--surface-1)] border border-[var(--border-subtle)] flex items-center justify-center group p-4 transition-colors duration-150"
        >
          {/* Subtle Decorative Aura */}
          <div className="absolute inset-0 bg-radial from-primary/5 via-transparent to-transparent opacity-70 pointer-events-none" />

          <AnimatePresence mode="wait">
            <Motion.img
              key={mainImage || DEFAULT_PRODUCT_IMAGE}
              src={mainImage || DEFAULT_PRODUCT_IMAGE}
              alt={productName}
              fetchPriority="high"
              decoding="async"
              onError={handleImageError}
              variants={IMAGE_CROSSFADE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              style={
                magnifierOn && lensPos.active
                  ? {
                      transformOrigin: `${lensPos.x}% ${lensPos.y}%`,
                      transform: "scale(1.85)",
                    }
                  : undefined
              }
              className={`w-full h-full object-contain p-3 mix-blend-multiply dark:mix-blend-normal z-10 transition-transform duration-200 ${
                magnifierOn
                  ? "cursor-zoom-in"
                  : "cursor-pointer group-hover:scale-105"
              }`}
              onClick={() => setIsLightboxOpen(true)}
            />
          </AnimatePresence>

          {/* Discount Badge */}
          {discountPercent > 0 && (
            <div className="absolute top-4 left-4 z-20 bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 text-white text-[10px] font-black px-3 py-1.5 rounded-lg shadow-md uppercase tracking-wider pointer-events-none flex items-center gap-1">
              <FiZap className="size-3 fill-current" aria-hidden="true" />
              <span>{t("imageGallery.saveBadge", { percent: discountPercent })}</span>
            </div>
          )}

          {/* Stage Controls: 3D Depth / Magnifier Toggle + Lightbox */}
          <div className="absolute bottom-3.5 right-3.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setMagnifierOn((prev) => !prev);
              }}
              aria-label={magnifierOn ? t("imageGallery.mode3dAria") : t("imageGallery.modeMagnifierAria")}
              title={magnifierOn ? t("imageGallery.mode3dAria") : t("imageGallery.modeMagnifierAria")}
              className={`hidden sm:inline-flex h-9 px-2.5 rounded-lg border text-[11px] font-semibold items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                magnifierOn
                  ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                  : "bg-white/90 dark:bg-dark-surface/90 text-slate-700 dark:text-slate-200 border-slate-200/70 dark:border-dark-border hover:border-[var(--accent-primary)]"
              }`}
            >
              {magnifierOn ? (
                <>
                  <ZoomIn className="size-3.5" aria-hidden="true" />
                  <span>2x</span>
                </>
              ) : (
                <>
                  <Box className="size-3.5" aria-hidden="true" />
                  <span>3D</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label={t("imageGallery.zoomAria")}
              className="size-9 bg-white/90 dark:bg-dark-surface/90 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-200 hover:scale-105 shadow-sm border border-slate-200/70 dark:border-dark-border cursor-pointer"
              title={t("imageGallery.zoomAria")}
            >
              <FiMaximize2 size={15} />
            </button>
          </div>

          {/* Quick Prev / Next overlay arrows on hover */}
          {displayImages && displayImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrevImage}
                aria-label={t("imageGallery.prevAria")}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 size-9 rounded-full bg-white/85 dark:bg-dark-surface/85 text-slate-700 dark:text-slate-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 shadow-sm border border-slate-200/60 dark:border-dark-border cursor-pointer"
              >
                <FiChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={handleNextImage}
                aria-label={t("imageGallery.nextAria")}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 size-9 rounded-full bg-white/85 dark:bg-dark-surface/85 text-slate-700 dark:text-slate-200 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 shadow-sm border border-slate-200/60 dark:border-dark-border cursor-pointer"
              >
                <FiChevronRight size={20} />
              </button>
            </>
          )}
        </div>
      </Tilt3DCard>

      {/* Thumbnail Navigation */}
      {displayImages && displayImages.length > 0 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
          {displayImages.map((img, idx) => {
            const isActive = mainImage === img.imageUrl;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setMainImage(img.imageUrl)}
                className={`flex-shrink-0 size-12 rounded-lg border-2 overflow-hidden transition-all p-1 bg-white dark:bg-dark-card cursor-pointer ${
                  isActive
                    ? "border-primary scale-105 shadow-md shadow-primary/20 ring-2 ring-primary/20"
                    : "border-slate-200/70 dark:border-dark-border opacity-70 hover:opacity-100 hover:border-slate-300"
                }`}
              >
                <img
                  src={img.imageUrl || DEFAULT_PRODUCT_IMAGE}
                  alt={t("imageGallery.thumbnailAlt", { index: idx + 1, name: productName })}
                  loading="lazy"
                  decoding="async"
                  onError={handleImageError}
                  className="w-full h-full object-contain rounded-md mix-blend-multiply dark:mix-blend-normal"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Mini Trust Bar (An Tâm Mua Sắm Ngay Dưới Ảnh) */}
      <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-dark-card/50 border border-slate-100 dark:border-dark-border space-y-2">
        <div className="text-[11px] font-bold text-slate-700 dark:text-dark-text-secondary flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-900 dark:text-white font-extrabold">
            <FiShield className="size-3.5 text-emerald-500 shrink-0" /> {t("imageGallery.trustTitle")}
          </span>
          <span className="text-[10px] text-primary dark:text-primary-light">
            {t("imageGallery.trustBrand")}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5 truncate">
            <FiCheckCircle className="size-3.5 text-emerald-500 shrink-0" />
            <span className="truncate">{t("imageGallery.trustCheckOnDelivery")}</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <FiPackage className="size-3.5 text-primary shrink-0" />
            <span className="truncate">{t("imageGallery.trustShockproof")}</span>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      <RadixDialog.Root open={isLightboxOpen} onOpenChange={(open) => { if (!open) setIsLightboxOpen(false); }}>
        <AnimatePresence>
          {isLightboxOpen && (
            <RadixDialog.Portal forceMount>
              <RadixDialog.Overlay asChild>
                <Motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsLightboxOpen(false)}
                  className="fixed inset-0 z-[99998] bg-black/94"
                />
              </RadixDialog.Overlay>
              <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 select-none overscroll-contain pointer-events-none">
                <RadixDialog.Content
                  aria-modal="true"
                  aria-label={t("imageGallery.viewImageAria", { name: productName })}
                  className="pointer-events-auto relative w-full h-full flex items-center justify-center focus:outline-none"
                  onClick={() => setIsLightboxOpen(false)}
                >
                  <RadixDialog.Title className="sr-only">
                    {t("imageGallery.viewImageAria", { name: productName })}
                  </RadixDialog.Title>
            {/* Close Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLightboxOpen(false);
              }}
              aria-label={t("imageGallery.closeLightboxAria")}
              className="absolute top-5 right-5 z-[100000] size-12 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20 shadow-2xl"
              title={t("imageGallery.closeLightboxTitle")}
            >
              <FiX size={26} />
            </button>

            {/* Navigation Left/Right Buttons */}
            {displayImages && displayImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label={t("imageGallery.prevAria")}
                  className="absolute left-4 sm:left-8 z-[100000] size-12 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
                  title={t("imageGallery.prevAria")}
                >
                  <FiChevronLeft size={28} />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label={t("imageGallery.nextAria")}
                  className="absolute right-4 sm:right-8 z-[100000] size-12 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
                  title={t("imageGallery.nextAria")}
                >
                  <FiChevronRight size={28} />
                </button>
              </>
            )}

            {/* Main Image Container */}
            <Motion.div
              variants={MODAL_VARIANTS}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative max-w-5xl max-h-[85dvh] flex items-center justify-center p-2"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={mainImage || DEFAULT_PRODUCT_IMAGE}
                alt={productName}
                onError={handleImageError}
                className="max-w-full max-h-[80dvh] object-contain drop-shadow-2xl"
              />
            </Motion.div>
                </RadixDialog.Content>
              </div>
            </RadixDialog.Portal>
          )}
        </AnimatePresence>
      </RadixDialog.Root>
    </div>
  );
};

export default React.memo(ImageGallery);
