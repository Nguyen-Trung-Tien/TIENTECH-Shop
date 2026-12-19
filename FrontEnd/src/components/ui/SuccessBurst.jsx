import React from "react";
import { m } from "framer-motion";

const PARTICLES = [
  { x: -72, y: -56, color: "#10b981", size: 8, delay: 0.02 },
  { x: 74, y: -52, color: "#3b82f6", size: 7, delay: 0.04 },
  { x: -86, y: -10, color: "#f59e0b", size: 6, delay: 0.06 },
  { x: 88, y: -8, color: "#14b8a6", size: 8, delay: 0.03 },
  { x: -54, y: -78, color: "#6366f1", size: 6, delay: 0.05 },
  { x: 52, y: -82, color: "#ec4899", size: 7, delay: 0.02 },
  { x: -32, y: -66, color: "#22c55e", size: 5, delay: 0.08 },
  { x: 30, y: -70, color: "#f97316", size: 6, delay: 0.07 },
  { x: -64, y: 26, color: "#0ea5e9", size: 6, delay: 0.06 },
  { x: 64, y: 28, color: "#eab308", size: 6, delay: 0.05 },
  { x: -18, y: -90, color: "#8b5cf6", size: 5, delay: 0.09 },
  { x: 18, y: -92, color: "#10b981", size: 5, delay: 0.04 },
];

export const SuccessBurst = ({ active = true, className = "" }) => {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center ${className}`}
    >
      {PARTICLES.map((p, idx) => (
        <m.span
          key={idx}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 1, 0], x: p.x, y: p.y, scale: [0.4, 1.1, 0.8] }}
          transition={{ duration: 0.9, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
          style={{
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          className="absolute rounded-full"
        />
      ))}
    </div>
  );
};

export default SuccessBurst;
