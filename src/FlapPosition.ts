/**
 * Flap position is reported in degrees. The detent chips are the command, so
 * this readout is the measured wing position, which lags the selected detent.
 * One decimal reveals partial travel; whole degrees would look like a step.
 */
export function formatFlapPosition(actual: number | undefined): string {
  if (actual === undefined || !Number.isFinite(actual)) return '—'
  return `${actual.toFixed(1)}°`
}
