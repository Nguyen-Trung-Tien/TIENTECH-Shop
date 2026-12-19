import React, { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * SafeImage with native lazy loading, shimmer placeholder, and lucide-react fallback.
 */
export const SafeImage = ({
  src,
  alt = "",
  className = "",
  wrapperClassName = "",
  loading = "lazy",
  decoding = "async",
  fetchPriority,
  ...props
}) => {
  const [state, setState] = useState({ src, status: src ? "loading" : "error" });
  const status = state.src !== src ? (src ? "loading" : "error") : state.status;

  return (
    <div className={cn("relative overflow-hidden bg-[var(--surface-2)]", wrapperClassName)}>
      {status === "loading" && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--surface-2)] animate-pulse"
        />
      )}
      {status === "error" || !src ? (
        <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
          <ImageOff className="size-6 opacity-60" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          onLoad={() => setState({ src, status: "loaded" })}
          onError={() => setState({ src, status: "error" })}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-200",
            status === "loaded" ? "opacity-100" : "opacity-0",
            className
          )}
          {...props}
        />
      )}
    </div>
  );
};

export default SafeImage;
