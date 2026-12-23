import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { composeCustomBudgetBouquet } from "../../server/domain/budgetComposer"
import {
  applyStockDelta,
  calculateRibbonMeters,
  calculateTotalStems,
  calculateWrappingSheets,
  ceilHalf,
  round2,
} from "../../server/domain/inventoryWaste"
import {
  calculateOrderPricing,
  isMarginBelowTarget,
} from "../../server/domain/pricing"
import { checkSlotAvailability } from "../../server/domain/slotCheck"

describe("inventoryWaste domain rules", () => {
  it("returns fixed wrapping sheets and ribbon meters per size", () => {
    assert.equal(calculateWrappingSheets("MINI"), 1.5)
    assert.equal(calculateWrappingSheets("MEDIUM"), 2.5)
    assert.equal(calculateWrappingSheets("LARGE"), 3.5)
    assert.equal(calculateRibbonMeters("MINI"), 0.8)
    assert.equal(calculateRibbonMeters("MEDIUM"), 1.2)
    assert.equal(calculateRibbonMeters("LARGE"), 1.8)
  })

  it("applies 15% waste buffer and rounds up to 0.5 sheets", () => {
    assert.equal(calculateWrappingSheets("MEDIUM", 2), 2.5)
    assert.equal(calculateWrappingSheets("LARGE", 3), 3.5)
    assert.equal(ceilHalf(2.01), 2.5)
  })

  it("rounds fractional REAL deltas without floating point drift", () => {
    assert.equal(round2(0.1 + 0.2), 0.3)
    assert.equal(applyStockDelta(3.5, -1.5), 2)
    assert.equal(applyStockDelta(3.5, -1.2), 2.3)
    assert.equal(calculateTotalStems(2, 4), 8)
  })
})

describe("pricing domain rules", () => {
  it("splits service fee 30%/70% and adds Rp2.500 overhead into HPP", () => {
    const result = calculateOrderPricing({
      bouquetSize: "MEDIUM",
      materialCostTotal: 20_000,
      catalogSellingSubtotal: 55_000,
    })
    assert.equal(result.serviceFee, 25_000)
    assert.equal(result.serviceMaterialCost, 7_500)
    assert.equal(result.serviceLaborValue, 17_500)
    assert.equal(result.overheadFee, 2_500)
    assert.equal(result.estimatedHpp, 30_000)
    assert.equal(result.totalPrice, 80_000)
    assert.equal(result.estimatedProfit, 50_000)
    assert.equal(result.marginPct, 62.5)
    assert.equal(isMarginBelowTarget(result.marginPct, 40), false)
    assert.equal(isMarginBelowTarget(27, 40), true)
  })
})

describe("slotCheck domain rules", () => {
  it("allows order when bouquet and minute capacity remain", () => {
    const res = checkSlotAvailability(
      {
        slotDate: "2026-12-25",
        maxBouquets: 5,
        bookedBouquets: 2,
        maxCraftMinutes: 240,
        bookedMinutes: 60,
      },
      45
    )
    assert.equal(res.isAvailable, true)
    assert.equal(res.availableBouquets, 3)
    assert.equal(res.availableMinutes, 180)
  })

  it("rejects when bouquet capacity or minutes are exceeded", () => {
    const full = checkSlotAvailability(
      {
        slotDate: "2026-12-25",
        maxBouquets: 5,
        bookedBouquets: 5,
        maxCraftMinutes: 240,
        bookedMinutes: 60,
      },
      30
    )
    assert.equal(full.isAvailable, false)
    assert.equal(full.reason, "BOUQUET_CAPACITY_FULL")

    const slow = checkSlotAvailability(
      {
        slotDate: "2026-12-25",
        maxBouquets: 5,
        bookedBouquets: 2,
        maxCraftMinutes: 240,
        bookedMinutes: 220,
      },
      45
    )
    assert.equal(slow.isAvailable, false)
    assert.equal(slow.reason, "MINUTES_CAPACITY_EXCEEDED")
  })
})

describe("budgetComposer domain rules", () => {
  it("never exceeds budgetMax and respects minimum 2 flowers rule", () => {
    const result = composeCustomBudgetBouquet(
      [
        {
          id: "cat_rose",
          name: "Mawar Pipewire",
          itemType: "CENTERPIECE",
          craftType: "PIPEWIRE",
          sellingPrice: 18_000,
          stemsPerPack: 1,
          craftMinutes: 15,
          isActive: true,
        },
        {
          id: "cat_fmn",
          name: "Forget Me Not Pack",
          itemType: "FILLER",
          craftType: "ARTIFICIAL",
          sellingPrice: 12_000,
          stemsPerPack: 4,
          craftMinutes: 5,
          isActive: true,
        },
      ],
      80_000,
      "MEDIUM"
    )
    assert.ok(result.totalPrice <= 80_000)
    assert.equal(result.meetsMinFlowers, true)
    assert.ok(result.totalStems >= 2)
  })
})
