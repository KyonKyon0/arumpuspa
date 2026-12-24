/**
 * Centralized Indonesian formatting helpers for Arumpuspa UI.
 * Pair numeric outputs with `className="tabular-nums"` so tables and KPI cards align cleanly.
 */

const RUPIAH_INT = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

const DATE_TIME_ID = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

const DATE_ID = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

/**
 * Format an amount into Indonesian Rupiah string without trailing decimals.
 * Example: `formatRupiah(-12500)` -> `"-Rp12.500"`.
 */
export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  if (safe < 0) {
    return `-Rp${RUPIAH_INT.format(Math.abs(safe))}`
  }
  return `Rp${RUPIAH_INT.format(safe)}`
}

/**
 * Format a decimal quantity using Indonesian comma separator while avoiding float noise.
 * Example: `formatDecimal(3.5)` -> `"3,5"`, `formatDecimal(12)` -> `"12"`.
 */
export function formatDecimal(value: number, maxFractionDigits = 2): string {
  const safe = Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(safe)
}

/**
 * Format a material quantity with its unit (e.g. `"3,5 lembar"`, `"1,2 meter"`).
 */
export function formatQuantity(value: number, unit: string): string {
  return `${formatDecimal(value)} ${unit}`
}

/**
 * Format a percentage using Indonesian decimal formatting.
 * Example: `formatPercent(42.5)` -> `"42,5%"`.
 */
export function formatPercent(value: number, maxFractionDigits = 1): string {
  return `${formatDecimal(value, maxFractionDigits)}%`
}

/**
 * Format an ISO datetime string into compact Indonesian display format.
 * Returns the original string unchanged if parsing fails.
 */
export function formatDateTimeID(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${DATE_TIME_ID.format(date).replace(":", ".")}`
}

/**
 * Format an ISO date or datetime string into Indonesian date format (`22 Des 2026`).
 * Returns the original string unchanged if parsing fails.
 */
export function formatDateID(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return DATE_ID.format(date)
}

/**
 * Format agent step duration in milliseconds (switches to seconds at `>= 1000 ms`).
 */
export function formatDurationMs(ms: number): string {
  const safe = Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0
  if (safe >= 1000) {
    return `${formatDecimal(safe / 1000, 1)} dtk`
  }
  return `${safe} ms`
}

const ORDER_MODE_LABELS: Record<string, string> = {
  PACKAGE: "Paket Jadi",
  CUSTOM_ITEM: "Custom Item",
  CUSTOM_BUDGET: "Custom Budget",
}

/**
 * Round a fractional numeric quantity to 2 decimals to prevent float drift.
 */
export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Format order mode enum values into readable Indonesian labels without underscores.
 */
export function formatOrderMode(mode: string): string {
  if (ORDER_MODE_LABELS[mode]) return ORDER_MODE_LABELS[mode]
  return mode
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}
