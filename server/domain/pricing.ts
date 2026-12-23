import {
  type BouquetSize,
  FIXED_OVERHEAD_PER_ORDER,
  SERVICE_FEE_BY_SIZE,
  SERVICE_FEE_MATERIAL_RATIO,
} from "../../shared/constants"
import { round2 } from "./inventoryWaste"

export interface PricingInput {
  bouquetSize: BouquetSize
  materialCostTotal: number
  catalogSellingSubtotal: number
  serviceFeeOverride?: number
  overheadFeeOverride?: number
}

export interface PricingBreakdown {
  serviceFee: number
  serviceMaterialCost: number
  serviceLaborValue: number
  overheadFee: number
  estimatedHpp: number
  totalPrice: number
  estimatedProfit: number
  marginPct: number
}

/**
 * Deterministic order pricing & HPP math (zero LLM math).
 * Splits service fee into 30% consumable material cost (into HPP) and 70% labor value.
 * Adds fixed Rp2.500 overhead per order into HPP.
 */
export function calculateOrderPricing(input: PricingInput): PricingBreakdown {
  const serviceFee = Math.max(
    0,
    Math.round(input.serviceFeeOverride ?? SERVICE_FEE_BY_SIZE[input.bouquetSize])
  )
  const serviceMaterialCost = Math.round(serviceFee * SERVICE_FEE_MATERIAL_RATIO)
  const serviceLaborValue = serviceFee - serviceMaterialCost
  const overheadFee = Math.max(
    0,
    Math.round(input.overheadFeeOverride ?? FIXED_OVERHEAD_PER_ORDER)
  )
  const estimatedHpp =
    Math.max(0, Math.round(input.materialCostTotal)) +
    serviceMaterialCost +
    overheadFee
  const totalPrice =
    Math.max(0, Math.round(input.catalogSellingSubtotal)) + serviceFee
  const estimatedProfit = totalPrice - estimatedHpp
  const marginPct =
    totalPrice > 0 ? round2((estimatedProfit / totalPrice) * 100) : 0

  return {
    serviceFee,
    serviceMaterialCost,
    serviceLaborValue,
    overheadFee,
    estimatedHpp,
    totalPrice,
    estimatedProfit,
    marginPct,
  }
}

/** Checks whether margin drops below the store's target margin threshold. */
export function isMarginBelowTarget(marginPct: number, targetMarginPct: number): boolean {
  return round2(marginPct) < round2(targetMarginPct)
}
