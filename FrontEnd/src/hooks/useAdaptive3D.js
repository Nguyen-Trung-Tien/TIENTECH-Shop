import { useEffect, useState } from "react";

let cachedWebGLSupport = null;

export const detectWebGLSupport = () => {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext("experimental-webgl");
    cachedWebGLSupport = Boolean(gl);
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
};

export const getAdaptive3DCapabilities = () => {
  if (typeof window === "undefined") {
    return {
      tier: "static",
      allowWebGL: false,
      allowTilt: false,
      allowTouchRotate: false,
      reducedMotion: false,
      isCoarsePointer: false,
    };
  }

  const reducedMotion = Boolean(
    window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
  );
  const isCoarsePointer = Boolean(
    window.matchMedia?.("(pointer: coarse)")?.matches ||
      window.innerWidth < 768,
  );
  const cores =
    typeof navigator !== "undefined" && navigator.hardwareConcurrency
      ? Number(navigator.hardwareConcurrency)
      : 8;
  const deviceMemory =
    typeof navigator !== "undefined" && "deviceMemory" in navigator
      ? Number(navigator.deviceMemory)
      : 8;
  const isLowPowerDevice = cores <= 4 || deviceMemory <= 2;
  const hasWebGL = detectWebGLSupport();

  if (reducedMotion) {
    return {
      tier: "static",
      allowWebGL: false,
      allowTilt: false,
      allowTouchRotate: false,
      reducedMotion: true,
      isCoarsePointer,
    };
  }

  const allowWebGL = hasWebGL && !isLowPowerDevice;
  const allowTilt = !isCoarsePointer && !isLowPowerDevice;
  const allowTouchRotate = !isLowPowerDevice;
  const tier = allowWebGL && allowTilt ? "full" : allowWebGL ? "touch-light" : "static";

  return {
    tier,
    allowWebGL,
    allowTilt,
    allowTouchRotate,
    reducedMotion: false,
    isCoarsePointer,
  };
};

/**
 * Adaptive 3D Performance Guardrail Hook.
 * Automatically disables heavy WebGL / 3D Tilt when:
 * - prefers-reduced-motion: reduce is enabled
 * - device has low hardware concurrency (<= 4 cores) or low memory
 * - pointer is coarse / mobile (< 768px) -> disables card tilt to keep 60fps scrolling
 */
export const useAdaptive3D = () => {
  const [caps, setCaps] = useState(() => getAdaptive3DCapabilities());

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;

    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMq = window.matchMedia("(pointer: coarse)");

    const update = () => setCaps(getAdaptive3DCapabilities());

    motionMq.addEventListener?.("change", update);
    pointerMq.addEventListener?.("change", update);
    window.addEventListener("resize", update, { passive: true });

    return () => {
      motionMq.removeEventListener?.("change", update);
      pointerMq.removeEventListener?.("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return caps;
};

export default useAdaptive3D;
