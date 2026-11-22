/** Relax animation timing in milliseconds. One cell takes fadeOutMs + fadeInMs.
 * Shared by the placement loop and CSS animations so they stay in sync. */
export const RELAX_TIMING = {
  fadeOutMs: 600,
  fadeInMs: 700
} as const;
