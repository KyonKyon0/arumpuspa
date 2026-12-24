import crypto from "node:crypto"
import { and, eq } from "drizzle-orm"
import { ORDER_CODE_PREFIX } from "../../shared/constants"
import type {
  CatalogItemType,
  CraftType,
  MaterialCategory,
  MaterialUnit,
} from "../../shared/schemas"
import type {
  AgentCatalogItem,
  AgentMaterial,
  AgentSlotStatus,
  AgentToolDeps,
  AgentWarning,
  ApprovalCheckpointInput,
  ApprovalCheckpointResult,
  DomainEvaluationInput,
  DomainEvaluationResult,
} from "../agent/contracts"
import { getDb } from "../db/client"
import {
  agentRuns,
  catalogItems,
  materials,
  orderItems,
  orders,
  productionSlots,
  stores,
} from "../db/schema"
import {
  calculateRibbonMeters,
  calculateTotalStems,
  calculateWrappingSheets,
  round2,
} from "../domain/inventoryWaste"
import { calculateOrderPricing, isMarginBelowTarget } from "../domain/pricing"
import { checkSlotAvailability } from "../domain/slotCheck"

/**
 * Production Turso + deterministic domain implementation of `AgentToolDeps`.
 * Enforces strict `store_id` tenant scoping, `Map` O(1) lookups, and zero
 * stock/slot/ledger mutation during intake checkpoints.
 */
export function createTursoAgentDeps(): AgentToolDeps {
  return {
    async getStoreProfile(storeId) {
      const [row] = await getDb()
        .select({
          id: stores.id,
          slug: stores.slug,
          name: stores.name,
          targetMarginPct: stores.targetMarginPct,
          dailyCapacityDefault: stores.dailyCapacityDefault,
          dailyMinutesDefault: stores.dailyMinutesDefault,
        })
        .from(stores)
        .where(eq(stores.id, storeId))
        .limit(1)
      if (!row) {
        throw new Error(`STORE_NOT_FOUND:${storeId}`)
      }
      return row
    },

    async getCatalog(storeId): Promise<AgentCatalogItem[]> {
      const rows = await getDb()
        .select()
        .from(catalogItems)
        .where(and(eq(catalogItems.storeId, storeId), eq(catalogItems.isActive, 1)))
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        itemType: r.itemType as CatalogItemType,
        craftType: r.craftType as CraftType,
        sellingPrice: r.sellingPrice,
        stemsPerPack: r.stemsPerPack,
        craftMinutes: r.craftMinutes,
        bomRecipe: (r.bomRecipeJson ?? []).map((b) => ({
          materialId: b.material_id,
          qtyNeeded: b.qty_needed,
        })),
        isActive: r.isActive === 1,
      }))
    },

    async getMaterials(storeId): Promise<AgentMaterial[]> {
      const rows = await getDb()
        .select()
        .from(materials)
        .where(eq(materials.storeId, storeId))
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category as MaterialCategory,
        color: r.color,
        unit: r.unit as MaterialUnit,
        stockQty: round2(r.stockQty),
        minStock: round2(r.minStock),
        unitCost: r.unitCost,
      }))
    },

    async getSlot(storeId, slotDate): Promise<AgentSlotStatus> {
      const db = getDb()
      const [slot] = await db
        .select()
        .from(productionSlots)
        .where(
          and(
            eq(productionSlots.storeId, storeId),
            eq(productionSlots.slotDate, slotDate)
          )
        )
        .limit(1)

      if (slot) {
        const checked = checkSlotAvailability(slot, 0, 1)
        return {
          slotDate: slot.slotDate,
          maxBouquets: slot.maxBouquets,
          bookedBouquets: slot.bookedBouquets,
          maxCraftMinutes: slot.maxCraftMinutes,
          bookedMinutes: slot.bookedMinutes,
          availableBouquets: checked.availableBouquets,
          availableMinutes: checked.availableMinutes,
          isAvailable: checked.isAvailable,
        }
      }

      const store = await this.getStoreProfile(storeId)
      return {
        slotDate,
        maxBouquets: store.dailyCapacityDefault,
        bookedBouquets: 0,
        maxCraftMinutes: store.dailyMinutesDefault,
        bookedMinutes: 0,
        availableBouquets: store.dailyCapacityDefault,
        availableMinutes: store.dailyMinutesDefault,
        isAvailable: store.dailyCapacityDefault > 0,
      }
    },

    async runDomainRules(storeId, input: DomainEvaluationInput): Promise<DomainEvaluationResult> {
      const [store, catalog, matList] = await Promise.all([
        this.getStoreProfile(storeId),
        this.getCatalog(storeId),
        this.getMaterials(storeId),
      ])

      const catalogMap = new Map(catalog.map((c) => [c.id, c]))
      const materialMap = new Map(matList.map((m) => [m.id, m]))
      const bomNeeds = new Map<string, number>()

      let catalogSellingSubtotal = 0
      let totalCraftMinutes = 0
      let totalStems = 0
      let hasNonCatalogLock = false
      const warnings: AgentWarning[] = []

      for (const item of input.items) {
        if (item.isNonCatalog || !item.catalogItemId) {
          hasNonCatalogLock = true
          continue
        }
        const cat = catalogMap.get(item.catalogItemId)
        if (!cat) {
          hasNonCatalogLock = true
          continue
        }
        catalogSellingSubtotal += cat.sellingPrice * item.qtyPacks
        totalCraftMinutes += cat.craftMinutes * item.qtyPacks
        totalStems += calculateTotalStems(item.qtyPacks, cat.stemsPerPack)

        for (const bom of cat.bomRecipe) {
          const prev = bomNeeds.get(bom.materialId) ?? 0
          bomNeeds.set(bom.materialId, round2(prev + bom.qtyNeeded * item.qtyPacks))
        }
      }

      if (input.orderMode === "CUSTOM_ITEM" && totalStems > 0 && totalStems < 2) {
        warnings.push({
          code: "MIN_FLOWERS_NOT_MET",
          severity: "MEDIUM",
          message: "Pesanan custom minimal terdiri dari 2 tangkai/item bunga.",
        })
      }

      if (hasNonCatalogLock) {
        warnings.push({
          code: "NON_CATALOG_LOCK",
          severity: "HIGH",
          message: "Ada bunga di luar katalog. Penjual wajib mengisi harga dan durasi kerja.",
        })
      }

      let materialCostTotal = 0
      const stockShortages: DomainEvaluationResult["stockShortages"] = []
      for (const [materialId, neededQty] of bomNeeds.entries()) {
        const mat = materialMap.get(materialId)
        if (!mat) continue
        materialCostTotal += Math.round(neededQty * mat.unitCost)
        const remaining = round2(mat.stockQty - neededQty)
        if (remaining < 0) {
          stockShortages.push({
            materialId: mat.id,
            materialName: mat.name,
            neededQty,
            availableQty: mat.stockQty,
            unit: mat.unit,
          })
          warnings.push({
            code: "INSUFFICIENT_STOCK",
            severity: "HIGH",
            message: `Stok ${mat.name} kurang (${mat.stockQty}/${neededQty} ${mat.unit}).`,
          })
        } else if (remaining <= mat.minStock) {
          warnings.push({
            code: "LOW_STOCK_AFTER_ORDER",
            severity: "LOW",
            message: `Sisa ${mat.name} akan menipis (${remaining} ${mat.unit}).`,
          })
        }
      }

      const pricing = calculateOrderPricing({
        bouquetSize: input.bouquetSize,
        materialCostTotal,
        catalogSellingSubtotal,
      })

      if (isMarginBelowTarget(pricing.marginPct, store.targetMarginPct)) {
        warnings.push({
          code: "LOW_MARGIN",
          severity: "MEDIUM",
          message: `Margin ${pricing.marginPct}% di bawah target toko ${store.targetMarginPct}%.`,
        })
      }

      return {
        bouquetSize: input.bouquetSize,
        wrappingSheetsNeeded: calculateWrappingSheets(input.bouquetSize),
        ribbonMetersNeeded: calculateRibbonMeters(input.bouquetSize),
        serviceFee: pricing.serviceFee,
        serviceMaterialCost: pricing.serviceMaterialCost,
        serviceLaborValue: pricing.serviceLaborValue,
        overheadFee: pricing.overheadFee,
        estimatedHpp: pricing.estimatedHpp,
        totalPrice: pricing.totalPrice,
        estimatedProfit: pricing.estimatedProfit,
        marginPct: pricing.marginPct,
        totalCraftMinutes,
        hasNonCatalogLock,
        stockShortages,
        warnings,
      }
    },

    async findSubstitutions(storeId, missingMaterialId): Promise<AgentMaterial[]> {
      const all = await this.getMaterials(storeId)
      const target = all.find((m) => m.id === missingMaterialId)
      if (!target) return []
      return all.filter(
        (m) =>
          m.id !== target.id &&
          m.category === target.category &&
          m.stockQty > m.minStock
      )
    },

    async saveOrderCheckpoint(input: ApprovalCheckpointInput): Promise<ApprovalCheckpointResult> {
      const db = getDb()
      const existing = input.existingCheckpoint
      const orderId = existing?.orderId ?? `ord_${crypto.randomBytes(6).toString("hex")}`
      const agentRunId = existing?.agentRunId ?? `run_${crypto.randomBytes(6).toString("hex")}`
      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "")
      const orderCode =
        existing?.orderCode ??
        `${ORDER_CODE_PREFIX}-${dateStamp}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`
      const now = new Date().toISOString()

      const catalog = await this.getCatalog(input.storeId)
      const catalogMap = new Map(catalog.map((c) => [c.id, c]))
      const stepsLogJson = input.stepsLog.map((s) => ({
        stage: s.stage,
        model: s.model,
        tool_name: s.toolName,
        input: s.input,
        output: s.output,
        duration_ms: s.durationMs,
        status: s.status,
      }))
      const warningsJson = input.warnings.map((w) => ({
        code: w.code,
        severity: w.severity,
        message: w.message,
      }))

      await db.transaction(async (tx) => {
        if (existing) {
          await tx
            .update(orders)
            .set({
              orderMode: input.orderMode,
              rawChatText: input.rawChatText,
              wrappingColor: input.wrappingColor ?? null,
              cardText: input.cardText ?? null,
              pickupDatetime: input.pickupDatetime,
              serviceFee: input.evaluation.serviceFee,
              overheadFee: input.evaluation.overheadFee,
              totalPrice: input.evaluation.totalPrice,
              estimatedHpp: input.evaluation.estimatedHpp,
              estimatedProfit: input.evaluation.estimatedProfit,
              status: "PENDING_APPROVAL",
              updatedAt: now,
            })
            .where(and(eq(orders.id, orderId), eq(orders.storeId, input.storeId)))

          await tx.delete(orderItems).where(eq(orderItems.orderId, orderId))
        } else {
          await tx.insert(orders).values({
            id: orderId,
            storeId: input.storeId,
            orderCode,
            source: input.source,
            customerName: input.customerName,
            customerEmail: input.customerEmail?.trim() || null,
            customerContact: input.customerContact?.trim() || null,
            orderMode: input.orderMode,
            rawChatText: input.rawChatText,
            wrappingColor: input.wrappingColor ?? null,
            cardText: input.cardText ?? null,
            pickupDatetime: input.pickupDatetime,
            serviceFee: input.evaluation.serviceFee,
            overheadFee: input.evaluation.overheadFee,
            totalPrice: input.evaluation.totalPrice,
            estimatedHpp: input.evaluation.estimatedHpp,
            estimatedProfit: input.evaluation.estimatedProfit,
            paymentStatus: "UNPAID",
            status: "PENDING_APPROVAL",
            emailStatus: "PENDING",
            createdAt: now,
            updatedAt: now,
          })
        }

        if (input.items.length > 0) {
          await tx.insert(orderItems).values(
            input.items.map((item) => {
              const cat = item.catalogItemId ? catalogMap.get(item.catalogItemId) : undefined
              return {
                id: `oi_${crypto.randomBytes(6).toString("hex")}`,
                orderId,
                catalogItemId: item.catalogItemId,
                customItemName: item.customItemName ?? null,
                color: item.color ?? null,
                craftType: item.craftType ?? cat?.craftType ?? null,
                qtyPacks: item.qtyPacks,
                unitPrice: cat?.sellingPrice ?? 0,
                isNonCatalog: item.isNonCatalog || !cat ? 1 : 0,
              }
            })
          )
        }

        if (existing) {
          await tx
            .update(agentRuns)
            .set({
              status: "PENDING_APPROVAL",
              intentJson: input.intent as unknown as Record<string, unknown>,
              stepsLogJson,
              proposedCompositionJson: input.evaluation as unknown as Record<string, unknown>,
              proposedReply: input.proposedReply,
              warningsJson,
            })
            .where(and(eq(agentRuns.id, agentRunId), eq(agentRuns.storeId, input.storeId)))
        } else {
          await tx.insert(agentRuns).values({
            id: agentRunId,
            storeId: input.storeId,
            orderId,
            status: "PENDING_APPROVAL",
            intentJson: input.intent as unknown as Record<string, unknown>,
            stepsLogJson,
            proposedCompositionJson: input.evaluation as unknown as Record<string, unknown>,
            proposedReply: input.proposedReply,
            warningsJson,
            createdAt: now,
          })
        }
      })

      return {
        orderId,
        orderCode,
        agentRunId,
        status: "PENDING_APPROVAL",
      }
    },
  }
}
