import React, { useRef, useState, useCallback } from "react";
import { m as Motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useAdaptive3D } from "../../hooks/useAdaptive3D";
import { TILT_SPRING } from "../../styles/motion";
import { cn } from "../../utils/cn";

/**
 * GPU-composited 3D Perspective Tilt + Specular Glare Card.
 * - Uses only transform & opacity (zero layout thrash).
 * - Automatically disables tilt & glare on mobile touch devices, low-power hardware,
 *   or when prefers-reduced-motion is active.
 */
const Tilt3DCard = ({
  children,
  className = "",
  maxTilt = 5,
  glare = true,
  glareOpacity = 0.14,
  perspective = 950,
  disabled = false,
  ...rest
}) => {
  const { allowTilt } = useAdaptive3D();
  const cardRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, TILT_SPRING);
  const smoothY = useSpring(mouseY, TILT_SPRING);

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  const active = allowTilt && !disabled;

  const handlePointerMove = useCallback(
    (e) => {
      if (!active || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      mouseX.set(x);
      mouseY.set(y);
      if (glare) {
        cardRef.current.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
        cardRef.current.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
      }
    },
    [active, glare, mouseX, mouseY],
  );

  const handlePointerEnter = useCallback(() => {
    if (!active) return;
    setIsHovered(true);
  }, [active]);

  const handlePointerLeave = useCallback(() => {
    if (!active) return;
    setIsHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  }, [active, mouseX, mouseY]);

  if (!active) {
    return (
      <div className={cn("relative min-w-0", className)} {...rest}>
        {children}
      </div>
    );
  }

  return (
    <div
      style={{ perspective: `${perspective}px` }}
      className="relative min-w-0 h-full"
    >
      <Motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
          willChange: isHovered ? "transform" : "auto",
        }}
        className={cn("relative h-full min-w-0", className)}
        {...rest}
      >
        {children}
        {glare && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200 z-30"
            style={{
              opacity: isHovered ? glareOpacity : 0,
              background:
                "radial-gradient(circle 220px at var(--glare-x, 50%) var(--glare-y, 50%), rgba(255,255,255,0.65), rgba(59,130,246,0.18) 45%, transparent 75%)",
            }}
          />
        )}
      </Motion.div>
    </div>
  );
};

export default React.memo(Tilt3DCard);
