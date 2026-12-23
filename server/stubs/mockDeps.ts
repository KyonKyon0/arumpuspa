import {
  FIXED_OVERHEAD_PER_ORDER,
  MIN_CUSTOM_FLOWERS,
  ORDER_CODE_PREFIX,
  RIBBON_METERS_BY_SIZE,
  SERVICE_FEE_BY_SIZE,
  SERVICE_FEE_LABOR_RATIO,
  SERVICE_FEE_MATERIAL_RATIO,
  WRAPPING_SHEETS_BY_SIZE,
  type BouquetSize,
} from "../../shared/constants"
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

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * 100% synthetic catalog & material fixtures aligned with Hana's frontend mocks
 * (`src/api/mocks/*`) so Ridho's agent pipeline runs & tests cleanly without DB.
 * Swap to Oscar's Turso-backed `server/services/agentDeps.ts` at integration.
 */
export const MOCK_STORE_PROFILE = {
  id: "store_demo_01",
  slug: "arumpuspa-demo",
  name: "Arumpuspa",
  targetMarginPct: 40,
  dailyCapacityDefault: 5,
  dailyMinutesDefault: 240,
}

export const DEFAULT_MOCK_MATERIALS: AgentMaterial[] = [
  {
    id: "mat_wrap_blue",
    name: "Kertas Wrapping Cellophane Biru",
    category: "WRAPPING",
    color: "biru",
    unit: "lembar",
    stockQty: 3.5,
    minStock: 3,
    unitCost: 3000,
  },
  {
    id: "mat_wrap_sage",
    name: "Kertas Wrapping Cellophane Sage",
    category: "WRAPPING",
    color: "sage",
    unit: "lembar",
    stockQty: 8.0,
    minStock: 3,
    unitCost: 3000,
  },
  {
    id: "mat_wrap_pink",
    name: "Kertas Wrapping Cellophane Pink",
    category: "WRAPPING",
    color: "pink",
    unit: "lembar",
    stockQty: 1.5,
    minStock: 3,
    unitCost: 3000,
  },
  {
    id: "mat_ribbon_cream",
    name: "Pita Satin Krem",
    category: "RIBBON",
    color: "krem",
    unit: "meter",
    stockQty: 6.0,
    minStock: 2,
    unitCost: 2000,
  },
  {
    id: "mat_pipe_blue",
    name: "Kawat Bulu Biru Pastel",
    category: "PIPEWIRE",
    color: "biru",
    unit: "batang",
    stockQty: 40,
    minStock: 10,
    unitCost: 800,
  },
  {
    id: "mat_yarn_pink",
    name: "Benang Milk Cotton Pink",
    category: "YARN",
    color: "pink",
    unit: "gram",
    stockQty: 150,
    minStock: 50,
    unitCost: 175,
  },
]

export const DEFAULT_MOCK_CATALOG: AgentCatalogItem[] = [
  {
    id: "cat_rose",
    name: "Mawar Crochet",
    itemType: "CENTERPIECE",
    craftType: "CROCHET",
    sellingPrice: 15000,
    stemsPerPack: 1,
    craftMinutes: 25,
    bomRecipe: [{ materialId: "mat_yarn_pink", qtyNeeded: 80 }],
    isActive: true,
  },
  {
    id: "cat_lily_blue",
    name: "Lily Pipewire Biru",
    itemType: "CENTERPIECE",
    craftType: "PIPEWIRE",
    sellingPrice: 18000,
    stemsPerPack: 1,
    craftMinutes: 20,
    bomRecipe: [{ materialId: "mat_pipe_blue", qtyNeeded: 6 }],
    isActive: true,
  },
  {
    id: "cat_fmn",
    name: "Forget Me Not",
    itemType: "FILLER",
    craftType: "PIPEWIRE",
    sellingPrice: 9000,
    stemsPerPack: 4,
    craftMinutes: 12,
    bomRecipe: [{ materialId: "mat_pipe_blue", qtyNeeded: 4 }],
    isActive: true,
  },
  {
    id: "cat_mini_daffodil",
    name: "Mini Daffodil",
    itemType: "FILLER",
    craftType: "PIPEWIRE",
    sellingPrice: 8000,
    stemsPerPack: 2,
    craftMinutes: 10,
    bomRecipe: [{ materialId: "mat_pipe_blue", qtyNeeded: 3 }],
    isActive: true,
  },
  {
    id: "cat_pkg_50k",
    name: "Paket 50k Standar",
    itemType: "PACKAGE",
    craftType: "MIXED",
    sellingPrice: 50000,
    stemsPerPack: 3,
    craftMinutes: 35,
    bomRecipe: [{ materialId: "mat_pipe_blue", qtyNeeded: 6 }],
    isActive: true,
  },
]

function inferSizeFromUnits(totalUnits: number, requested: BouquetSize): BouquetSize {
  if (totalUnits >= 7) return "LARGE"
  if (totalUnits >= 4) return "MEDIUM"
  return requested
}

function findWrappingMaterial(
  materials: AgentMaterial[],
  color?: string
): AgentMaterial | undefined {
  const wraps = materials.filter((m) => m.category === "WRAPPING")
  if (!color) return wraps[0]
  const normalized = color.trim().toLowerCase()
  return (
    wraps.find((m) => m.color.toLowerCase().includes(normalized)) ??
    wraps[0]
  )
}

export interface MockDepsInstance extends AgentToolDeps {
  savedCheckpoints: Array<ApprovalCheckpointInput & ApprovalCheckpointResult>
  reset(): void
}

/**
 * In-memory stub implementation of `AgentToolDeps` following the deterministic
 * rules locked in `AGENTS.md` §3.2 so agent & webhook tests run offline.
 */
export function createMockDeps(options?: {
  materials?: AgentMaterial[]
  catalog?: AgentCatalogItem[]
  bookedBouquets?: number
  bookedMinutes?: number
}): MockDepsInstance {
  let materials = (options?.materials ?? DEFAULT_MOCK_MATERIALS).map((m) => ({ ...m }))
  const catalog = (options?.catalog ?? DEFAULT_MOCK_CATALOG).map((c) => ({ ...c }))
  const savedCheckpoints: Array<ApprovalCheckpointInput & ApprovalCheckpointResult> = []
  let seq = 0

  return {
    savedCheckpoints,

    reset() {
      materials = (options?.materials ?? DEFAULT_MOCK_MATERIALS).map((m) => ({ ...m }))
      savedCheckpoints.length = 0
      seq = 0
    },

    async getStoreProfile(storeId) {
      return { ...MOCK_STORE_PROFILE, id: storeId }
    },

    async getCatalog() {
      return catalog.filter((c) => c.isActive).map((c) => ({ ...c }))
    },

    async getMaterials() {
      return materials.map((m) => ({ ...m }))
    },

    async getSlot(_storeId, slotDate): Promise<AgentSlotStatus> {
      const bookedBouquets = options?.bookedBouquets ?? 2
      const bookedMinutes = options?.bookedMinutes ?? 95
      const availableBouquets = Math.max(0, MOCK_STORE_PROFILE.dailyCapacityDefault - bookedBouquets)
      const availableMinutes = Math.max(0, MOCK_STORE_PROFILE.dailyMinutesDefault - bookedMinutes)
      return {
        slotDate,
        maxBouquets: MOCK_STORE_PROFILE.dailyCapacityDefault,
        bookedBouquets,
        maxCraftMinutes: MOCK_STORE_PROFILE.dailyMinutesDefault,
        bookedMinutes,
        availableBouquets,
        availableMinutes,
        isAvailable: availableBouquets > 0 && availableMinutes >= 20,
      }
    },

    async runDomainRules(_storeId, input: DomainEvaluationInput): Promise<DomainEvaluationResult> {
      const warnings: AgentWarning[] = []
      const materialNeed = new Map<string, number>()

      let flowerPriceTotal = 0
      let flowerCostTotal = 0
      let totalCraftMinutes = 0
      let totalPacks = 0
      let hasNonCatalogLock = false

      for (const item of input.items) {
        const qty = Math.max(1, item.qtyPacks)
        totalPacks += qty
        if (item.isNonCatalog || !item.catalogItemId) {
          hasNonCatalogLock = true
          warnings.push({
            code: "NON_CATALOG_LOCK",
            severity: "CRITICAL",
            message: `Item "${item.customItemName ?? "Custom"}" belum ada di katalog. Penjual wajib mengisi harga jual, estimasi modal, dan menit kerja sebelum menyetujui.`,
          })
          continue
        }

        const cat = catalog.find((c) => c.id === item.catalogItemId)
        if (!cat) {
          hasNonCatalogLock = true
          warnings.push({
            code: "UNKNOWN_CATALOG_ITEM",
            severity: "CRITICAL",
            message: `Item katalog (${item.catalogItemId}) tidak ditemukan. Tandai sebagai non-katalog dan beri harga manual.`,
          })
          continue
        }

        flowerPriceTotal += cat.sellingPrice * qty
        totalCraftMinutes += cat.craftMinutes * qty

        for (const bom of cat.bomRecipe) {
          const mat = materials.find((m) => m.id === bom.materialId)
          const needed = round2(bom.qtyNeeded * qty)
          materialNeed.set(bom.materialId, round2((materialNeed.get(bom.materialId) ?? 0) + needed))
          if (mat) {
            flowerCostTotal += Math.round(mat.unitCost * needed)
          }
        }
      }

      if (input.orderMode === "CUSTOM_ITEM" && totalPacks < MIN_CUSTOM_FLOWERS) {
        const cheapestFiller = catalog
          .filter((c) => c.itemType === "FILLER")
          .sort((a, b) => a.sellingPrice - b.sellingPrice)[0]
        warnings.push({
          code: "MIN_CUSTOM_FLOWERS",
          severity: "MEDIUM",
          message: `Minimal ${MIN_CUSTOM_FLOWERS} bunga/item untuk pesanan custom satuan.`,
          suggestion: cheapestFiller
            ? `Tambahkan 1 pack ${cheapestFiller.name} (Rp${cheapestFiller.sellingPrice.toLocaleString("id-ID")}, ${cheapestFiller.stemsPerPack} tangkai/pack).`
            : undefined,
        })
      }

      const bouquetSize = inferSizeFromUnits(totalPacks, input.bouquetSize)
      const wrappingSheetsNeeded = WRAPPING_SHEETS_BY_SIZE[bouquetSize]
      const ribbonMetersNeeded = RIBBON_METERS_BY_SIZE[bouquetSize]
      const serviceFee = SERVICE_FEE_BY_SIZE[bouquetSize]
      const serviceMaterialCost = Math.round(serviceFee * SERVICE_FEE_MATERIAL_RATIO)
      const serviceLaborValue = Math.round(serviceFee * SERVICE_FEE_LABOR_RATIO)
      const overheadFee = FIXED_OVERHEAD_PER_ORDER

      const wrapMat = findWrappingMaterial(materials, input.wrappingColor)
      if (wrapMat) {
        materialNeed.set(
          wrapMat.id,
          round2((materialNeed.get(wrapMat.id) ?? 0) + wrappingSheetsNeeded)
        )
      }
      const ribbonMat = materials.find((m) => m.category === "RIBBON")
      if (ribbonMat) {
        materialNeed.set(
          ribbonMat.id,
          round2((materialNeed.get(ribbonMat.id) ?? 0) + ribbonMetersNeeded)
        )
      }

      const stockShortages: DomainEvaluationResult["stockShortages"] = []
      for (const [materialId, neededQty] of materialNeed.entries()) {
        const mat = materials.find((m) => m.id === materialId)
        if (!mat) continue
        if (round2(mat.stockQty) < neededQty) {
          stockShortages.push({
            materialId: mat.id,
            materialName: mat.name,
            neededQty,
            availableQty: round2(mat.stockQty),
            unit: mat.unit,
          })
          warnings.push({
            code: "INSUFFICIENT_STOCK",
            severity: "HIGH",
            message: `Stok ${mat.name} tidak cukup (butuh ${neededQty} ${mat.unit}, tersedia ${round2(mat.stockQty)} ${mat.unit}).`,
          })
        } else if (round2(mat.stockQty - neededQty) <= mat.minStock) {
          warnings.push({
            code: "LOW_STOCK_AFTER_ORDER",
            severity: "LOW",
            message: `Setelah pesanan ini, stok ${mat.name} menjadi ${round2(mat.stockQty - neededQty)} ${mat.unit} (<= batas minimum ${mat.minStock}).`,
          })
        }
      }

      let totalPrice = flowerPriceTotal + serviceFee
      if (input.orderMode === "PACKAGE" && input.budgetMax && input.budgetMax > 0) {
        totalPrice = input.budgetMax
      } else if (input.budgetMax && input.budgetMax > 0 && totalPrice > input.budgetMax) {
        warnings.push({
          code: "BUDGET_EXCEEDED",
          severity: "MEDIUM",
          message: `Total estimasi Rp${totalPrice.toLocaleString("id-ID")} melebihi budget Rp${input.budgetMax.toLocaleString("id-ID")}.`,
        })
      }

      const estimatedHpp = flowerCostTotal + serviceMaterialCost + overheadFee
      const estimatedProfit = totalPrice - estimatedHpp
      const marginPct = totalPrice > 0 ? round2((estimatedProfit / totalPrice) * 100) : 0

      if (!hasNonCatalogLock && marginPct < MOCK_STORE_PROFILE.targetMarginPct) {
        warnings.push({
          code: "LOW_MARGIN",
          severity: "HIGH",
          message: `Estimasi margin ${marginPct}% berada di bawah target ${MOCK_STORE_PROFILE.targetMarginPct}%.`,
          suggestion: "Pertimbangkan substitusi filler kawat bulu atau penyesuaian harga paket.",
        })
      }

      return {
        bouquetSize,
        wrappingSheetsNeeded,
        ribbonMetersNeeded,
        serviceFee,
        serviceMaterialCost,
        serviceLaborValue,
        overheadFee,
        estimatedHpp,
        totalPrice,
        estimatedProfit,
        marginPct,
        totalCraftMinutes: totalCraftMinutes || 25,
        hasNonCatalogLock,
        stockShortages,
        warnings,
      }
    },

    async findSubstitutions(_storeId, missingMaterialId) {
      const target = materials.find((m) => m.id === missingMaterialId)
      if (!target) return []
      return materials.filter(
        (m) =>
          m.id !== target.id &&
          m.category === target.category &&
          m.stockQty > m.minStock
      )
    },

    async saveOrderCheckpoint(input): Promise<ApprovalCheckpointResult> {
      seq += 1
      const dateCompact = input.pickupDatetime.slice(0, 10).replace(/-/g, "") || "20261223"
      const result: ApprovalCheckpointResult = {
        orderId: `ord_agent_${seq}`,
        orderCode: `${ORDER_CODE_PREFIX}-${dateCompact}-${String(seq).padStart(2, "0")}`,
        agentRunId: `run_agent_${seq}`,
        status: "PENDING_APPROVAL",
      }
      savedCheckpoints.push({ ...input, ...result })
      return result
    },
  }
}
