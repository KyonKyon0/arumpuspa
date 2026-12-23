import type { ChatCompletionTool } from "groq-sdk/resources/chat/completions"
import { z } from "zod"
import { BOUQUET_SIZES, CRAFT_TYPES, ORDER_MODES } from "../../shared/constants"
import type {
  AgentStepLog,
  AgentToolDeps,
  AgentWarning,
  DomainBouquetRequestItem,
  DomainEvaluationResult,
} from "./contracts"

const BouquetItemArgSchema = z.object({
  catalogItemId: z.string().nullable().default(null),
  customItemName: z.string().trim().max(100).optional(),
  color: z.string().trim().max(40).optional(),
  craftType: z.enum(CRAFT_TYPES).optional(),
  qtyPacks: z.number().int().min(1).max(20).default(1),
  isNonCatalog: z.boolean().default(false),
})

export const ToolSchemas = {
  check_catalog_and_rules: z.object({
    query: z.string().trim().max(100).optional(),
  }),
  compose_or_validate_bouquet: z.object({
    orderMode: z.enum(ORDER_MODES),
    bouquetSize: z.enum(BOUQUET_SIZES).default("MINI"),
    budgetMax: z.number().int().min(0).optional(),
    wrappingColor: z.string().trim().max(40).optional(),
    items: z.array(BouquetItemArgSchema).min(1).max(12),
    pickupDatetime: z.string().optional(),
  }),
  check_inventory_with_waste: z.object({
    wrappingColor: z.string().trim().max(40).optional(),
    bouquetSize: z.enum(BOUQUET_SIZES).default("MINI"),
    items: z.array(BouquetItemArgSchema).min(1).max(12),
  }),
  find_material_substitution: z.object({
    missingMaterialId: z.string().min(1),
  }),
  check_craft_time_and_slots: z.object({
    slotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
    estimatedCraftMinutes: z.number().int().min(1).max(600).default(30),
  }),
  create_approval_checkpoint: z.object({
    orderMode: z.enum(ORDER_MODES),
    wrappingColor: z.string().trim().max(40).optional(),
    cardText: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(300).optional(),
  }),
} as const

export type AgentToolName = keyof typeof ToolSchemas

/**
 * Tool definitions passed to Groq Stage 2 Orchestrator.
 * Zero pricing/HPP/stock math is delegated to the model; every numeric result
 * comes from `AgentToolDeps.runDomainRules` and repository queries.
 */
export const AGENT_TOOL_DEFINITIONS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "check_catalog_and_rules",
      description:
        "Ambil katalog produk aktif (beserta stemsPerPack & harga) dan aturan toko (target margin, minimal custom 2 bunga).",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Kata kunci bunga opsional" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compose_or_validate_bouquet",
      description:
        "Hitung harga, wrapping (buffer 15%, kelipatan 0.5), pita, biaya jasa 30%/70%, overhead Rp2.500, HPP, profit, margin, dan Non-Catalog Lock secara deterministik.",
      parameters: {
        type: "object",
        properties: {
          orderMode: { type: "string", enum: [...ORDER_MODES] },
          bouquetSize: { type: "string", enum: [...BOUQUET_SIZES] },
          budgetMax: { type: "number", description: "Batas budget pembeli (Rupiah)" },
          wrappingColor: { type: "string" },
          pickupDatetime: { type: "string" },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                catalogItemId: { type: ["string", "null"] },
                customItemName: { type: "string" },
                color: { type: "string" },
                craftType: { type: "string", enum: [...CRAFT_TYPES] },
                qtyPacks: { type: "number" },
                isNonCatalog: { type: "boolean" },
              },
              required: ["catalogItemId", "qtyPacks", "isNonCatalog"],
            },
          },
        },
        required: ["orderMode", "items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_inventory_with_waste",
      description:
        "Periksa ketersediaan bahan baku (termasuk wrapping pecahan dengan waste buffer 15% dan pita).",
      parameters: {
        type: "object",
        properties: {
          wrappingColor: { type: "string" },
          bouquetSize: { type: "string", enum: [...BOUQUET_SIZES] },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                catalogItemId: { type: ["string", "null"] },
                qtyPacks: { type: "number" },
                isNonCatalog: { type: "boolean" },
              },
              required: ["catalogItemId", "qtyPacks", "isNonCatalog"],
            },
          },
        },
        required: ["items"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "find_material_substitution",
      description:
        "Cari bahan alternatif dalam kategori yang sama ketika suatu bahan mengalami kekurangan stok.",
      parameters: {
        type: "object",
        properties: {
          missingMaterialId: { type: "string" },
        },
        required: ["missingMaterialId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_craft_time_and_slots",
      description:
        "Cek sisa slot buket dan menit pengerjaan produksi pada tanggal pengambilan (YYYY-MM-DD).",
      parameters: {
        type: "object",
        properties: {
          slotDate: { type: "string", description: "Format YYYY-MM-DD" },
          estimatedCraftMinutes: { type: "number" },
        },
        required: ["slotDate"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_approval_checkpoint",
      description:
        "Tandai analisis selesai dan siapkan checkpoint PENDING_APPROVAL untuk ditinjau penjual (tidak memotong stok).",
      parameters: {
        type: "object",
        properties: {
          orderMode: { type: "string", enum: [...ORDER_MODES] },
          wrappingColor: { type: "string" },
          cardText: { type: "string" },
          notes: { type: "string" },
        },
        required: ["orderMode"],
      },
    },
  },
]

export interface ToolLoopState {
  orderMode: z.infer<typeof ToolSchemas.create_approval_checkpoint>["orderMode"]
  wrappingColor?: string
  cardText?: string
  items: DomainBouquetRequestItem[]
  evaluation: DomainEvaluationResult | null
  warnings: AgentWarning[]
  checkpointRequested: boolean
}

export interface ToolExecutionResult {
  output: unknown
  stepLog: AgentStepLog
}

function mergeWarnings(existing: AgentWarning[], incoming: AgentWarning[]): void {
  const seen = new Set(existing.map((w) => `${w.code}:${w.message}`))
  for (const w of incoming) {
    const key = `${w.code}:${w.message}`
    if (!seen.has(key)) {
      seen.add(key)
      existing.push(w)
    }
  }
}

function parseRawArgs(rawArgs: string): unknown {
  if (!rawArgs.trim()) return {}
  return JSON.parse(rawArgs)
}

/**
 * Validates and executes a single orchestrator tool call against `AgentToolDeps`.
 * Never throws on malformed LLM arguments; returns structured error output and
 * records a `FAILED` step log so the loop can recover gracefully.
 */
export async function executeAgentTool(params: {
  name: string
  rawArgs: string
  storeId: string
  deps: AgentToolDeps
  state: ToolLoopState
}): Promise<ToolExecutionResult> {
  const { name, rawArgs, storeId, deps, state } = params
  const startedAt = Date.now()

  if (!(name in ToolSchemas)) {
    return {
      output: { error: "UNKNOWN_TOOL", message: `Tool "${name}" tidak dikenal.` },
      stepLog: {
        stage: "TOOL",
        toolName: name,
        input: rawArgs,
        output: { error: "UNKNOWN_TOOL" },
        durationMs: Date.now() - startedAt,
        status: "FAILED",
      },
    }
  }

  const toolName = name as AgentToolName
  let parsedRaw: unknown
  try {
    parsedRaw = parseRawArgs(rawArgs)
  } catch {
    return {
      output: { error: "INVALID_TOOL_JSON", message: "Argumen tool bukan JSON valid." },
      stepLog: {
        stage: "TOOL",
        toolName,
        input: rawArgs,
        output: { error: "INVALID_TOOL_JSON" },
        durationMs: Date.now() - startedAt,
        status: "FAILED",
      },
    }
  }

  const validation = ToolSchemas[toolName].safeParse(parsedRaw)
  if (!validation.success) {
    return {
      output: {
        error: "INVALID_TOOL_ARGS",
        message: "Argumen tool tidak sesuai skema.",
        issues: validation.error.issues.map((i) => i.message),
      },
      stepLog: {
        stage: "TOOL",
        toolName,
        input: parsedRaw,
        output: { error: "INVALID_TOOL_ARGS" },
        durationMs: Date.now() - startedAt,
        status: "FAILED",
      },
    }
  }

  const input = validation.data

  if (toolName === "check_catalog_and_rules") {
    const [store, catalog] = await Promise.all([
      deps.getStoreProfile(storeId),
      deps.getCatalog(storeId),
    ])
    const q = (input as z.infer<typeof ToolSchemas.check_catalog_and_rules>).query?.toLowerCase()
    const filtered = q ? catalog.filter((c) => c.name.toLowerCase().includes(q)) : catalog
    const output = {
      targetMarginPct: store.targetMarginPct,
      minCustomFlowers: 2,
      catalog: (filtered.length > 0 ? filtered : catalog).map((c) => ({
        id: c.id,
        name: c.name,
        itemType: c.itemType,
        craftType: c.craftType,
        sellingPrice: c.sellingPrice,
        stemsPerPack: c.stemsPerPack,
        craftMinutes: c.craftMinutes,
      })),
    }
    return {
      output,
      stepLog: {
        stage: "TOOL",
        toolName,
        input,
        output: { count: output.catalog.length, targetMarginPct: output.targetMarginPct },
        durationMs: Date.now() - startedAt,
        status: "DONE",
      },
    }
  }

  if (toolName === "compose_or_validate_bouquet") {
    const args = input as z.infer<typeof ToolSchemas.compose_or_validate_bouquet>
    const evaluation = await deps.runDomainRules(storeId, args)
    state.orderMode = args.orderMode
    state.wrappingColor = args.wrappingColor ?? state.wrappingColor
    state.items = args.items
    state.evaluation = evaluation
    mergeWarnings(state.warnings, evaluation.warnings)

    const status = evaluation.hasNonCatalogLock
      ? "LOCKED"
      : evaluation.warnings.some((w) => w.severity === "HIGH" || w.severity === "MEDIUM")
        ? "WARNING"
        : "DONE"

    return {
      output: evaluation,
      stepLog: {
        stage: "TOOL",
        toolName,
        input: { orderMode: args.orderMode, bouquetSize: args.bouquetSize, itemCount: args.items.length },
        output: {
          totalPrice: evaluation.totalPrice,
          estimatedHpp: evaluation.estimatedHpp,
          marginPct: evaluation.marginPct,
          wrappingSheetsNeeded: evaluation.wrappingSheetsNeeded,
          hasNonCatalogLock: evaluation.hasNonCatalogLock,
          shortages: evaluation.stockShortages.length,
        },
        durationMs: Date.now() - startedAt,
        status,
      },
    }
  }

  if (toolName === "check_inventory_with_waste") {
    const args = input as z.infer<typeof ToolSchemas.check_inventory_with_waste>
    const evaluation = await deps.runDomainRules(storeId, {
      orderMode: state.orderMode,
      bouquetSize: args.bouquetSize,
      wrappingColor: args.wrappingColor,
      items: args.items,
    })
    if (!state.evaluation) {
      state.evaluation = evaluation
      state.items = args.items
      state.wrappingColor = args.wrappingColor ?? state.wrappingColor
    }
    mergeWarnings(state.warnings, evaluation.warnings)

    const output = {
      wrappingSheetsNeeded: evaluation.wrappingSheetsNeeded,
      ribbonMetersNeeded: evaluation.ribbonMetersNeeded,
      stockShortages: evaluation.stockShortages,
    }
    return {
      output,
      stepLog: {
        stage: "TOOL",
        toolName,
        input: { bouquetSize: args.bouquetSize, wrappingColor: args.wrappingColor },
        output,
        durationMs: Date.now() - startedAt,
        status: evaluation.stockShortages.length > 0 ? "WARNING" : "DONE",
      },
    }
  }

  if (toolName === "find_material_substitution") {
    const args = input as z.infer<typeof ToolSchemas.find_material_substitution>
    const substitutes = await deps.findSubstitutions(storeId, args.missingMaterialId)
    const output = {
      missingMaterialId: args.missingMaterialId,
      substitutes: substitutes.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color,
        stockQty: s.stockQty,
        unit: s.unit,
      })),
    }
    return {
      output,
      stepLog: {
        stage: "TOOL",
        toolName,
        input,
        output,
        durationMs: Date.now() - startedAt,
        status: substitutes.length > 0 ? "DONE" : "WARNING",
      },
    }
  }

  if (toolName === "check_craft_time_and_slots") {
    const args = input as z.infer<typeof ToolSchemas.check_craft_time_and_slots>
    const slot = await deps.getSlot(storeId, args.slotDate)
    const fitsMinutes = slot.availableMinutes >= args.estimatedCraftMinutes
    const fits = slot.availableBouquets > 0 && fitsMinutes
    if (!fits) {
      mergeWarnings(state.warnings, [
        {
          code: "SLOT_CAPACITY_TIGHT",
          severity: "HIGH",
          message: `Slot produksi tanggal ${args.slotDate} tidak mencukupi (tersedia ${slot.availableBouquets} buket, ${slot.availableMinutes} menit).`,
        },
      ])
    }
    const output = { ...slot, fits }
    return {
      output,
      stepLog: {
        stage: "TOOL",
        toolName,
        input,
        output: {
          slotDate: slot.slotDate,
          bookedBouquets: slot.bookedBouquets,
          maxBouquets: slot.maxBouquets,
          bookedMinutes: slot.bookedMinutes,
          maxCraftMinutes: slot.maxCraftMinutes,
          fits,
        },
        durationMs: Date.now() - startedAt,
        status: fits ? "DONE" : "WARNING",
      },
    }
  }

  const args = input as z.infer<typeof ToolSchemas.create_approval_checkpoint>
  state.orderMode = args.orderMode
  state.wrappingColor = args.wrappingColor ?? state.wrappingColor
  state.cardText = args.cardText ?? state.cardText
  state.checkpointRequested = true

  return {
    output: { status: "READY_FOR_SELLER_APPROVAL", notes: args.notes ?? "" },
    stepLog: {
      stage: "TOOL",
      toolName: "create_approval_checkpoint",
      input,
      output: {
        status: state.evaluation?.hasNonCatalogLock ? "LOCKED" : "PENDING_APPROVAL",
      },
      durationMs: Date.now() - startedAt,
      status: state.evaluation?.hasNonCatalogLock ? "LOCKED" : "DONE",
    },
  }
}
