import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, Upload, Sparkles, ShoppingBag, ArrowRight, Loader2 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, Tooltip as RechartsTooltip } from "recharts";
import { PriceDisplay } from "../ui/DataDisplay";
import { SafeImage } from "../ui/SafeImage";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

/**
 * VisualSearchDropzone: drag-drop / upload / camera trigger with preview and scanning state.
 */
export const VisualSearchDropzone = ({
  onFileSelected,
  isScanning = false,
  previewUrl = "",
  className = "",
}) => {
  const { t } = useTranslation("common");
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (file && onFileSelected) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={cn(
        "relative rounded-[var(--radius-md)] border border-dashed p-5 text-center transition-colors",
        dragging
          ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]"
          : "border-[var(--border-strong)] bg-[var(--surface-2)]/60",
        className
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {previewUrl ? (
        <div className="relative mx-auto max-w-[200px] aspect-square rounded-[var(--radius-md)] overflow-hidden border border-[var(--border-subtle)] mb-3">
          <img src={previewUrl} alt="Visual search preview" className="w-full h-full object-cover" />
          {isScanning && (
            <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center gap-2 text-white">
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
              <span className="text-xs font-semibold">{t("widgets.visualAnalyzing")}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-2">
          <div className="size-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] flex items-center justify-center text-[var(--accent-primary)]">
            <Camera className="size-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {t("widgets.visualDropHint")}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {t("widgets.visualFormats")}
          </p>
        </div>
      )}

      <div className="mt-3 flex items-center justify-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          icon={Upload}
          disabled={isScanning}
          onClick={() => inputRef.current?.click()}
        >
          {t("widgets.visualChooseFile")}
        </Button>
      </div>
    </div>
  );
};

/**
 * InlineProductCard for AI Assistant recommendations inside chat stream.
 */
export const InlineProductCard = ({ product, onView, onAddToCart, className = "" }) => {
  const { t } = useTranslation("common");
  if (!product) return null;
  return (
    <div
      className={cn(
        "flex items-center gap-3 p-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] min-w-0",
        className
      )}
    >
      <SafeImage
        src={product.image || product.thumbnail}
        alt={product.name}
        wrapperClassName="size-14 rounded-[var(--radius-sm)] shrink-0 border border-[var(--border-subtle)]"
      />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[var(--text-primary)] truncate">{product.name}</p>
        <PriceDisplay price={product.price} originalPrice={product.originalPrice} size="sm" className="mt-0.5" />
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {onAddToCart && (
          <Button
            size="xs"
            variant="primary"
            icon={ShoppingBag}
            aria-label={t("widgets.addToCartAria", { name: product.name })}
            onClick={() => onAddToCart(product)}
          />
        )}
        {onView && (
          <Button
            size="xs"
            variant="outline"
            icon={ArrowRight}
            aria-label={t("widgets.viewProductAria", { name: product.name })}
            onClick={() => onView(product)}
          />
        )}
      </div>
    </div>
  );
};

export const AiStreamingMessage = ({ content, isStreaming = false, products = [], onViewProduct, onAddToCart }) => (
  <div className="space-y-2.5 min-w-0">
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed break-words">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary)] mb-1">
        <Sparkles className="size-3" aria-hidden="true" />
        <span>TIENTECH AI</span>
      </div>
      <p className="whitespace-pre-wrap">{content}</p>
      {isStreaming && (
        <span className="inline-block w-1.5 h-3.5 bg-[var(--accent-primary)] ml-1 animate-pulse align-middle" />
      )}
    </div>
    {products.length > 0 && (
      <div className="space-y-2">
        {products.map((p) => (
          <InlineProductCard
            key={p.id || p.slug}
            product={p}
            onView={onViewProduct}
            onAddToCart={onAddToCart}
          />
        ))}
      </div>
    )}
  </div>
);

export const FengShuiSwatchCard = ({ element, colorHex, label, selected = false, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect?.(element, colorHex)}
    aria-pressed={selected}
    className={cn(
      "flex items-center gap-2.5 p-2.5 rounded-[var(--radius-md)] border text-left transition-colors cursor-pointer",
      selected
        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]"
        : "border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-[var(--border-strong)]"
    )}
  >
    <span
      className="size-6 rounded-[var(--radius-sm)] border border-black/10 shrink-0"
      style={{ backgroundColor: colorHex }}
      aria-hidden="true"
    />
    <div className="min-w-0">
      <p className="text-xs font-bold text-[var(--text-primary)] truncate">{label}</p>
      <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase">{element}</p>
    </div>
  </button>
);

export const PricePredictorMiniChart = ({ data = [], className = "" }) => {
  if (!data.length) return null;
  return (
    <div className={cn("h-24 w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <RechartsTooltip
            contentStyle={{
              backgroundColor: "var(--surface-1)",
              borderColor: "var(--border-subtle)",
              borderRadius: "6px",
              fontSize: "11px",
            }}
          />
          <Area
            type="monotone"
            dataKey="price"
            stroke="var(--accent-primary)"
            fill="var(--accent-primary)"
            fillOpacity={0.12}
            strokeWidth={1.75}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
