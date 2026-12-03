import type { Transition, Variants } from "framer-motion";

/**
 * Shared PathTracker motion tokens.
 * Durations stay within 150-400ms with natural deceleration curves.
 * All components using these tokens run inside <MotionConfig reducedMotion="user">.
 */
export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
export const EASE_SUBTLE = [0.4, 0, 0.2, 1] as const;

export const TRANSITION_FAST: Transition = {
  duration: 0.16,
  ease: EASE_EDITORIAL,
};

export const TRANSITION_BASE: Transition = {
  duration: 0.24,
  ease: EASE_EDITORIAL,
};

export const TRANSITION_SLOW: Transition = {
  duration: 0.36,
  ease: EASE_EDITORIAL,
};

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.9,
};

export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_BASE,
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: TRANSITION_FAST,
  },
};

export const staggerContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.03,
    },
  },
};

export const staggerItemVariants: Variants = {
  initial: {
    opacity: 0,
    y: 10,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_BASE,
  },
};

export const fadeScaleVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.97,
  },
  animate: {
    opacity: 1,
    scale: 1,
    transition: TRANSITION_FAST,
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.15, ease: EASE_SUBTLE },
  },
};
