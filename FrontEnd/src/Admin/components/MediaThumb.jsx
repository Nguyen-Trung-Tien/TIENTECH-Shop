import React, { useState, useEffect } from "react";
import clsx from "clsx";
import { Package, User, Tag, Layers, ImageOff } from "lucide-react";

const VARIANT_CLASSES = {
  avatar:
    "size-8 rounded-lg bg-primary/10 text-primary border border-slate-200/70 dark:border-dark-border",
  table:
    "size-10 rounded-md bg-white dark:bg-dark-bg border border-slate-200/80 dark:border-dark-border p-0.5",
  tableCompact:
    "size-8 rounded-md bg-white dark:bg-dark-bg border border-slate-200/80 dark:border-dark-border p-0.5",
  preview:
    "size-24 sm:size-32 aspect-square rounded-lg bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border p-2",
};

const FALLBACK_ICONS = {
  product: Package,
  user: User,
  brand: Tag,
  category: Layers,
  image: ImageOff,
};

const FALLBACK_ICON_SIZES = {
  avatar: "size-4",
  table: "size-4",
  tableCompact: "size-3.5",
  preview: "size-7",
};

/**
 * Standardized Admin media frame ensuring consistent sizing across tables,
 * avatars, and modal previews with automatic broken-image fallback.
 */
const MediaThumb = ({
  src,
  alt = "",
  variant = "table",
  fallbackType = "product",
  fallbackText,
  fit,
  className = "",
  imgClassName = "",
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const resolvedFit = fit || (variant === "avatar" ? "cover" : "contain");
  const FallbackIcon = FALLBACK_ICONS[fallbackType] || Package;
  const iconSize = FALLBACK_ICON_SIZES[variant] || "size-4";
  const showImage = Boolean(src) && !hasError;

  return (
    <div
      className={clsx(
        "relative inline-flex items-center justify-center overflow-hidden shrink-0 select-none",
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.table,
        className,
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className={clsx(
            "w-full h-full",
            resolvedFit === "cover" ? "object-cover" : "object-contain",
            imgClassName,
          )}
        />
      ) : fallbackText ? (
        <span className="font-mono font-bold text-xs uppercase leading-none">
          {String(fallbackText).charAt(0)}
        </span>
      ) : (
        <FallbackIcon
          className={clsx(iconSize, "text-slate-300 dark:text-slate-600")}
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export default MediaThumb;
