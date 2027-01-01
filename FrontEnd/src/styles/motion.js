/**
 * Precision Tech Hybrid — Framer Motion 12 Unified Presets
 * Single Motion Seed per product:
 * - Precision Snap for navigation, modals, tabs, and cards
 * - Tactile Spring Press for purchase CTAs, add-to-cart, and favorites
 * - Designed to run under root <MotionConfig reducedMotion="user"> + <LazyMotion features={domAnimation} strict>
 */

export const PRECISION_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const TACTILE_SPRING = {
  type: "spring",
  stiffness: 500,
  damping: 26,
  mass: 0.7,
};

export const TILT_SPRING = {
  stiffness: 260,
  damping: 24,
  mass: 0.6,
};

export const SNAPPY_TRANSITION = {
  duration: 0.18,
  ease: [0.16, 1, 0.3, 1],
};

export const DRAWER_TRANSITION = {
  type: "spring",
  stiffness: 380,
  damping: 34,
};

export const TACTILE_PRESS = {
  whileHover: { scale: 1.015 },
  whileTap: { scale: 0.965 },
  transition: TACTILE_SPRING,
};

export const SNAP_HOVER = {
  whileHover: { y: -2 },
  transition: SNAPPY_TRANSITION,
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

export const IMAGE_CROSSFADE_VARIANTS = {
  initial: { opacity: 0, scale: 0.97 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
  },
  exit: {
    opacity: 0,
    scale: 1.02,
    transition: { duration: 0.14, ease: "easeIn" },
  },
};

export const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 10 },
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
