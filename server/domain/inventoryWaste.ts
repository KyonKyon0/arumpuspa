import {
  type BouquetSize,
  RIBBON_METERS_BY_SIZE,
  WRAPPING_SHEETS_BY_SIZE,
  WRAPPING_WASTE_BUFFER_RATIO,
} from "../../shared/constants"

/** Rounds fractional REAL stock values to 2 decimal places to avoid SQLite drift. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/** Rounds a quantity up to the nearest 0.5 unit (e.g. half sheets of wrapping paper). */
export function ceilHalf(value: number): number {
  return Math.ceil(round2(value) * 2) / 2
}

/** Returns wrapping sheets required including 15% waste buffer (ceil to 0.5 lembar). */
export function calculateWrappingSheets(
  size: BouquetSize,
  rawSheets?: number
): number {
  if (rawSheets === undefined) {
    return WRAPPING_SHEETS_BY_SIZE[size]
  }
  return ceilHalf(Math.max(0, rawSheets) * (1 + WRAPPING_WASTE_BUFFER_RATIO))
}

/** Returns ribbon meters required for the given bouquet size. */
export function calculateRibbonMeters(size: BouquetSize): number {
  return RIBBON_METERS_BY_SIZE[size]
}

/** Computes new stock quantity after applying a signed delta, rounded with `round2`. */
export function applyStockDelta(currentQty: number, delta: number): number {
  return round2(currentQty + delta)
}

/** Returns total physical stems represented by pack quantity * stems per pack. */
export function calculateTotalStems(qtyPacks: number, stemsPerPack: number): number {
  return Math.max(0, qtyPacks) * Math.max(1, stemsPerPack)
}
