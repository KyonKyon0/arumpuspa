import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { validateApprovalGate } from "../../server/domain/approvalGuard"

describe("approvalGuard HITL rules", () => {
  it("rejects non-PENDING_APPROVAL orders", () => {
    const res = validateApprovalGate({
      orderStatus: "CONFIRMED",
      items: [],
      baseMaterialCost: 0,
      finalServiceFee: 25_000,
    })
    assert.equal(res.ok, false)
    assert.equal(res.code, "INVALID_STATUS")
  })

  it("enforces Non-Catalog Lock when price/cost/minutes are missing", () => {
    const res = validateApprovalGate({
      orderStatus: "PENDING_APPROVAL",
      items: [
        {
          id: "oi_1",
          qtyPacks: 1,
          unitPrice: 0,
          unitCostOverride: null,
          craftMinutesOverride: null,
          isNonCatalog: true,
        },
      ],
      baseMaterialCost: 5_000,
      finalServiceFee: 25_000,
    })
    assert.equal(res.ok, false)
    assert.equal(res.code, "NON_CATALOG_LOCKED")
  })

  it("unlocks and recalculates deterministic HPP/margin when priced", () => {
    const res = validateApprovalGate({
      orderStatus: "PENDING_APPROVAL",
      items: [
        {
          id: "oi_1",
          qtyPacks: 2,
          unitPrice: 0,
          unitCostOverride: null,
          craftMinutesOverride: null,
          isNonCatalog: true,
        },
      ],
      nonCatalogPricing: [
        {
          orderItemId: "oi_1",
          unitPrice: 20_000,
          unitCostOverride: 8_000,
          craftMinutesOverride: 20,
        },
      ],
      baseMaterialCost: 4_000,
      finalServiceFee: 25_000,
    })
    assert.equal(res.ok, true)
    assert.deepEqual(res.unlockedItemIds, ["oi_1"])
    assert.equal(res.recalculated?.totalPrice, 65_000)
    // Material cost = 4000 + (8000*2) = 20000; service 30% = 7500; overhead = 2500
    assert.equal(res.recalculated?.estimatedHpp, 30_000)
    assert.equal(res.recalculated?.estimatedProfit, 35_000)
  })
})
