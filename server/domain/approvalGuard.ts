import type { NonCatalogPricingInput, OrderStatus } from "../../shared/schemas"
import { calculateOrderPricing, type PricingBreakdown } from "./pricing"
import type { BouquetSize } from "../../shared/constants"

export interface ApprovalItemSnapshot {
  id: string
  qtyPacks: number
  unitPrice: number
  unitCostOverride: number | null
  craftMinutesOverride: number | null
  isNonCatalog: boolean
}

export type ApprovalGuardErrorCode =
  | "INVALID_STATUS"
  | "NON_CATALOG_LOCKED"
  | "INVALID_NON_CATALOG_PRICING"

export interface ApprovalGuardResult {
  ok: boolean
  code?: ApprovalGuardErrorCode
  message?: string
  unlockedItemIds?: string[]
  recalculated?: PricingBreakdown
}

/**
 * Pure HITL guard validating order status and Non-Catalog Lock before any DB
 * commit. Enforced on the server even if UI buttons are bypassed.
 */
export function validateApprovalGate(input: {
  orderStatus: OrderStatus
  items: ApprovalItemSnapshot[]
  nonCatalogPricing?: NonCatalogPricingInput[]
  bouquetSize?: BouquetSize
  baseMaterialCost: number
  finalServiceFee: number
  overheadFee?: number
}): ApprovalGuardResult {
  if (input.orderStatus !== "PENDING_APPROVAL") {
    return {
      ok: false,
      code: "INVALID_STATUS",
      message: "Hanya pesanan berstatus PENDING_APPROVAL yang dapat disetujui.",
    }
  }

  const pricingMap = new Map<string, NonCatalogPricingInput>()
  for (const entry of input.nonCatalogPricing ?? []) {
    pricingMap.set(entry.orderItemId, entry)
  }

  const unlockedItemIds: string[] = []
  let sellingSubtotal = 0
  let totalMaterialCost = input.baseMaterialCost

  for (const item of input.items) {
    const override = pricingMap.get(item.id)
    if (item.isNonCatalog) {
      const unitPrice = override?.unitPrice ?? item.unitPrice
      const costOverride = override?.unitCostOverride ?? item.unitCostOverride
      const minutesOverride =
        override?.craftMinutesOverride ?? item.craftMinutesOverride

      if (
        unitPrice <= 0 ||
        costOverride === null ||
        costOverride === undefined ||
        minutesOverride === null ||
        minutesOverride === undefined ||
        minutesOverride < 1
      ) {
        return {
          ok: false,
          code: "NON_CATALOG_LOCKED",
          message:
            "Item non-katalog wajib memiliki harga jual (> 0), estimasi modal, dan menit pengerjaan sebelum disetujui.",
        }
      }
      unlockedItemIds.push(item.id)
      sellingSubtotal += unitPrice * item.qtyPacks
      totalMaterialCost += costOverride * item.qtyPacks
    } else {
      sellingSubtotal += item.unitPrice * item.qtyPacks
    }
  }

  const recalculated = calculateOrderPricing({
    bouquetSize: input.bouquetSize ?? "MEDIUM",
    materialCostTotal: totalMaterialCost,
    catalogSellingSubtotal: sellingSubtotal,
    serviceFeeOverride: input.finalServiceFee,
    overheadFeeOverride: input.overheadFee,
  })

  return {
    ok: true,
    unlockedItemIds,
    recalculated,
  }
}
