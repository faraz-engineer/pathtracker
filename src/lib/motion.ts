import type { Transition, Variants } from "framer-motion";

/**
 * Shared PathTracker motion tokens.
 * Spring-based within 150-500ms, GPU-friendly transform/opacity only.
 * All components run inside <MotionConfig reducedMotion="user">.
 */
export const EASE_PRODUCT = [0.22, 1, 0.36, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.7,
};

export const SPRING_SMOOTH: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const SPRING_GENTLE: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.18,
  ease: EASE_PRODUCT,
};

export const TRANSITION_BASE: Transition = {
  duration: 0.28,
  ease: EASE_PRODUCT,
};

export const TRANSITION_PROGRESS: Transition = {
  type: "spring",
  stiffness: 180,
  damping: 26,
  mass: 1,
};

export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: SPRING_SMOOTH,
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
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

export const staggerItemVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: SPRING_SMOOTH,
  },
};

export const listItemLayoutTransition = SPRING_SNAPPY;
