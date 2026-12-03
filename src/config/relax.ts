/** Relax animation timing in milliseconds. One cell takes fadeOutMs + fadeInMs.
 * Shared by the placement loop and CSS animations so they stay in sync. */
export const RELAX_TIMING = {
  fadeOutMs: 600,
  fadeInMs: 700
} as const;

/** The player's time per auto-placed cell (Settings.relaxStepMs): 100 ms steps,
 *  from 100 ms up to 1000 ms. */
export const RELAX_STEP = {
  min: 100,
  max: 1000,
  step: 100
} as const;

export function clampRelaxStep(ms: number): number {
  const snapped = Math.round(ms / RELAX_STEP.step) * RELAX_STEP.step;
  return Math.max(RELAX_STEP.min, Math.min(RELAX_STEP.max, snapped));
}

/** Split one cell's time between fade-out and reveal in the default ratio. */
export function relaxPhases(totalMs: number): { fadeOutMs: number; fadeInMs: number } {
  const total = clampRelaxStep(totalMs);
  const fadeOutMs = Math.round(total * RELAX_TIMING.fadeOutMs / (RELAX_TIMING.fadeOutMs + RELAX_TIMING.fadeInMs));
  return { fadeOutMs, fadeInMs: total - fadeOutMs };
}
