import {
  type BouquetSize,
  MIN_CUSTOM_FLOWERS,
  SERVICE_FEE_BY_SIZE,
} from "../../shared/constants"
import type { CatalogItemType, CraftType } from "../../shared/schemas"

export interface BudgetCatalogCandidate {
  id: string
  name: string
  itemType: CatalogItemType
  craftType: CraftType
  sellingPrice: number
  stemsPerPack: number
  craftMinutes: number
  isActive: boolean
}

export interface ComposedBudgetItem {
  catalogItemId: string
  name: string
  qtyPacks: number
  unitPrice: number
  subtotal: number
  totalStems: number
  craftMinutes: number
}

export interface BudgetCompositionResult {
  items: ComposedBudgetItem[]
  itemsSubtotal: number
  serviceFee: number
  totalPrice: number
  remainingBudget: number
  totalStems: number
  totalCraftMinutes: number
  meetsMinFlowers: boolean
}

/**
 * Deterministically composes a `CUSTOM_BUDGET` bouquet whose total price never
 * exceeds `budgetMax`, preferring centerpieces first and fillers next while
 * enforcing the minimum flower count rule (>= 2 stems).
 */
export function composeCustomBudgetBouquet(
  candidates: BudgetCatalogCandidate[],
  budgetMax: number,
  size: BouquetSize = "MEDIUM"
): BudgetCompositionResult {
  const serviceFee = SERVICE_FEE_BY_SIZE[size]
  const usableBudget = Math.max(0, Math.round(budgetMax) - serviceFee)

  const eligible = candidates
    .filter((item) => item.isActive && item.itemType !== "PACKAGE" && item.sellingPrice > 0)
    .sort((a, b) => {
      if (a.itemType !== b.itemType) {
        return a.itemType === "CENTERPIECE" ? -1 : 1
      }
      return a.sellingPrice - b.sellingPrice
    })

  const picked = new Map<string, ComposedBudgetItem>()
  let spent = 0
  let totalStems = 0
  let totalCraftMinutes = 0

  for (const item of eligible) {
    if (spent + item.sellingPrice > usableBudget) continue
    spent += item.sellingPrice
    totalStems += item.stemsPerPack
    totalCraftMinutes += item.craftMinutes
    picked.set(item.id, {
      catalogItemId: item.id,
      name: item.name,
      qtyPacks: 1,
      unitPrice: item.sellingPrice,
      subtotal: item.sellingPrice,
      totalStems: item.stemsPerPack,
      craftMinutes: item.craftMinutes,
    })
    if (totalStems >= MIN_CUSTOM_FLOWERS && picked.size >= 2) break
  }

  // Top up with cheapest fitting item while budget remains (O(c) linear scan).
  const cheapest =
    eligible.length > 0
      ? eligible.reduce((min, item) =>
          item.sellingPrice < min.sellingPrice ? item : min
        )
      : undefined
  while (cheapest && spent + cheapest.sellingPrice <= usableBudget && totalStems < 5) {
    spent += cheapest.sellingPrice
    totalStems += cheapest.stemsPerPack
    totalCraftMinutes += cheapest.craftMinutes
    const existing = picked.get(cheapest.id)
    if (existing) {
      existing.qtyPacks += 1
      existing.subtotal += cheapest.sellingPrice
      existing.totalStems += cheapest.stemsPerPack
      existing.craftMinutes += cheapest.craftMinutes
    } else {
      picked.set(cheapest.id, {
        catalogItemId: cheapest.id,
        name: cheapest.name,
        qtyPacks: 1,
        unitPrice: cheapest.sellingPrice,
        subtotal: cheapest.sellingPrice,
        totalStems: cheapest.stemsPerPack,
        craftMinutes: cheapest.craftMinutes,
      })
    }
  }

  const totalPrice = spent + serviceFee
  return {
    items: Array.from(picked.values()),
    itemsSubtotal: spent,
    serviceFee,
    totalPrice,
    remainingBudget: Math.max(0, Math.round(budgetMax) - totalPrice),
    totalStems,
    totalCraftMinutes,
    meetsMinFlowers: totalStems >= MIN_CUSTOM_FLOWERS,
  }
}
