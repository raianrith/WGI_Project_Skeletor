/** Paid Demand motion. Durations are seconds for framer-motion. */

export const duration = {
  fast: 0.15,
  base: 0.25,
  slow: 0.45,
} as const;

export const easeOut = [0.2, 0.8, 0.2, 1] as const;
export const easeInOut = [0.4, 0, 0.2, 1] as const;
export const stagger = 0.04;
export const barStagger = 0.03;
