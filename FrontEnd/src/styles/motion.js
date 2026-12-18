/**
 * Precision Tech Hybrid — Framer Motion 12 Presets
 * Fast, crisp springs designed to be wrapped in <MotionConfig reducedMotion="user">.
 */

export const PRECISION_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SNAPPY_TRANSITION = {
  duration: 0.16,
  ease: [0.16, 1, 0.3, 1],
};

export const DRAWER_TRANSITION = {
  type: "spring",
  stiffness: 380,
  damping: 34,
};

export const MODAL_VARIANTS = {
  hidden: { opacity: 0, scale: 0.97, y: 6 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SNAPPY_TRANSITION,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 4,
    transition: { duration: 0.12, ease: "easeIn" },
  },
};

export const FADE_UP_VARIANTS = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SNAPPY_TRANSITION,
  },
};

export const RAIL_VARIANTS = {
  hidden: { x: "100%", opacity: 0.6 },
  visible: {
    x: 0,
    opacity: 1,
    transition: DRAWER_TRANSITION,
  },
  exit: {
    x: "100%",
    opacity: 0.6,
    transition: { duration: 0.18, ease: "easeIn" },
  },
};
