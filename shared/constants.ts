/**
 * Deterministic domain constants shared across backend rules and frontend UI.
 * Source of truth: docs/06-spec.md & AGENTS.md.
 */

export const ORDER_CODE_PREFIX = "ARP"

export const BOUQUET_SIZES = ["MINI", "MEDIUM", "LARGE"] as const
export type BouquetSize = (typeof BOUQUET_SIZES)[number]

/** Wrapping paper sheets (includes 15% waste buffer, rounded up to 0.5 lembar). */
export const WRAPPING_SHEETS_BY_SIZE: Record<BouquetSize, number> = {
  MINI: 1.5,
  MEDIUM: 2.5,
  LARGE: 3.5,
}

/** Ribbon length in meters per bouquet size. */
export const RIBBON_METERS_BY_SIZE: Record<BouquetSize, number> = {
  MINI: 0.8,
  MEDIUM: 1.2,
  LARGE: 1.8,
}

/** Standard service fee (Rupiah) per bouquet size. */
export const SERVICE_FEE_BY_SIZE: Record<BouquetSize, number> = {
  MINI: 20_000,
  MEDIUM: 25_000,
  LARGE: 30_000,
}

export const SERVICE_FEE_MATERIAL_RATIO = 0.3
export const SERVICE_FEE_LABOR_RATIO = 0.7
export const FIXED_OVERHEAD_PER_ORDER = 2_500
export const WRAPPING_WASTE_BUFFER_RATIO = 0.15
export const MIN_CUSTOM_FLOWERS = 2

export const USER_ROLES = ["SELLER", "DEMO"] as const
export const MATERIAL_CATEGORIES = [
  "WRAPPING",
  "RIBBON",
  "PIPEWIRE",
  "YARN",
  "ARTIFICIAL",
  "ACCESSORY",
] as const
export const MATERIAL_UNITS = ["lembar", "meter", "batang", "gram", "pcs"] as const
export const CATALOG_ITEM_TYPES = ["PACKAGE", "CENTERPIECE", "FILLER"] as const
export const CRAFT_TYPES = ["CROCHET", "PIPEWIRE", "ARTIFICIAL", "MIXED"] as const
export const ORDER_SOURCES = [
  "PUBLIC_LINK",
  "WEB_PASTE",
  "SIMULATOR",
  "WEBHOOK_N8N",
] as const
export const ORDER_MODES = ["PACKAGE", "CUSTOM_ITEM", "CUSTOM_BUDGET"] as const
export const PAYMENT_STATUSES = ["UNPAID", "DP", "PAID"] as const
export const ORDER_STATUSES = [
  "ANALYZING",
  "PENDING_APPROVAL",
  "CONFIRMED",
  "IN_PRODUCTION",
  "COMPLETED",
  "REJECTED",
] as const
export const EMAIL_STATUSES = [
  "PENDING",
  "SENT",
  "FAILED",
  "SKIPPED_NO_EMAIL",
] as const
export const AGENT_RUN_STATUSES = [
  "ANALYZING",
  "FAQ_CLOSED",
  "PENDING_APPROVAL",
  "APPROVED",
  "EDITED_APPROVED",
  "REJECTED",
  "FAILED",
] as const
export const RESTOCK_STATUSES = ["PENDING_APPROVAL", "APPROVED", "REJECTED"] as const
export const LEDGER_ENTRY_TYPES = [
  "REVENUE",
  "COGS_HPP",
  "RESTOCK_EXPENSE",
  "OVERHEAD",
] as const
export const WARNING_SEVERITIES = [
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const
