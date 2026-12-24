import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions"
import type {
  AgentStepLog,
  AgentToolDeps,
  AgentWarning,
  DomainEvaluationResult,
} from "./contracts"
import type { GroqAgentClient } from "./groqClient"
import {
  AGENT_TOOL_DEFINITIONS,
  executeAgentTool,
  type ToolLoopState,
} from "./tools"

const MAX_TOOL_ITERATIONS = 4
const READ_ONLY_TOOLS = new Set([
  "check_catalog_and_rules",
  "find_material_substitution",
  "check_craft_time_and_slots",
])

const ORCHESTRATOR_SYSTEM_PROMPT = `Kamu adalah Stage 2 Orchestrator untuk asisten operasional toko buket bunga Arumpuspa.
Tugasmu: validasi pesanan dengan tool deterministik secara efisien, lalu berhenti di checkpoint PENDING_APPROVAL.

Aturan keras:
1. DILARANG menghitung harga, HPP, profit, margin, lembar wrapping, atau sisa slot sendiri. Selalu gunakan tool.
2. Katalog aktif & aturan toko sudah disertakan di pesan awal — JANGAN memanggil check_catalog_and_rules ulang.
3. Dalam satu giliran, langsung panggil compose_or_validate_bouquet (tandai isNonCatalog: true jika bunga tidak ada di katalog!) dan check_craft_time_and_slots (YYYY-MM-DD).
4. Setelah itu, jika ada stockShortages panggil find_material_substitution; lalu langsung panggil create_approval_checkpoint.
5. Untuk permintaan custom budget (mis. 80k), pilih kombinasi bunga katalog agar total (harga bunga + biaya jasa 20k/25k/30k) sedekat mungkin dan <= budget, minimal 2 item bunga.
6. Untuk item bundle (mis. Forget Me Not stemsPerPack=4), isi qtyPacks=1 untuk 1 pack (bukan 4).`

export interface OrchestratorRunInput {
  storeId: string
  rawMessage: string
  pickupDatetime: string
  deps: AgentToolDeps
  client: GroqAgentClient
  maxIterations?: number
}

export interface OrchestratorRunOutput {
  state: ToolLoopState
  evaluation: DomainEvaluationResult
  stepsLog: AgentStepLog[]
  warnings: AgentWarning[]
  usedFallback: boolean
}

/**
 * Runs Stage 2 adaptive tool calling loop against `AgentToolDeps`.
 * Enforces deterministic math by running a fallback domain evaluation if the
 * model terminates without explicitly invoking `compose_or_validate_bouquet`.
 */
export async function runOrchestrator(
  input: OrchestratorRunInput
): Promise<OrchestratorRunOutput> {
  const { storeId, rawMessage, pickupDatetime, deps, client } = input
  const maxIterations = input.maxIterations ?? MAX_TOOL_ITERATIONS
  const slotDate = pickupDatetime.slice(0, 10)

  const state: ToolLoopState = {
    orderMode: "CUSTOM_ITEM",
    items: [],
    evaluation: null,
    warnings: [],
    checkpointRequested: false,
  }

  const stepsLog: AgentStepLog[] = []
  let usedFallback = false

  const [store, catalog] = await Promise.all([
    deps.getStoreProfile(storeId),
    deps.getCatalog(storeId),
  ])

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: ORCHESTRATOR_SYSTEM_PROMPT },
    {
      role: "user",
      content: JSON.stringify({
        buyerMessage: rawMessage.trim(),
        pickupDatetime,
        slotDate,
        storeRules: {
          targetMarginPct: store.targetMarginPct,
          minCustomFlowers: 2,
          serviceFeeBySize: { MINI: 20000, MEDIUM: 25000, LARGE: 30000 },
        },
        activeCatalog: catalog.map((c) => ({
          id: c.id,
          name: c.name,
          itemType: c.itemType,
          craftType: c.craftType,
          sellingPrice: c.sellingPrice,
          stemsPerPack: c.stemsPerPack,
        })),
      }),
    },
  ]

  for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
    const completionRes = await client.completeWithTools({
      stage: "orchestrator",
      messages,
      tools: AGENT_TOOL_DEFINITIONS,
      toolChoice: "auto",
      temperature: 0.1,
      maxTokens: 1200,
    })

    if (completionRes.telemetry.usedFallback) {
      usedFallback = true
    }

    const message = completionRes.data.choices[0]?.message
    const toolCalls = message?.tool_calls ?? []

    stepsLog.push({
      stage: "ORCHESTRATOR",
      model: completionRes.telemetry.model,
      input: { iteration, messageCount: messages.length },
      output: {
        plannedTools: toolCalls.map((tc) => tc.function.name),
        usedFallback: completionRes.telemetry.usedFallback,
        ...(completionRes.telemetry.primaryErrorCode
          ? { primaryErrorCode: completionRes.telemetry.primaryErrorCode }
          : {}),
      },
      durationMs: completionRes.telemetry.durationMs,
      status: completionRes.telemetry.usedFallback ? "WARNING" : "DONE",
    })

    if (toolCalls.length === 0) {
      break
    }

    messages.push({
      role: "assistant",
      content: message?.content ?? null,
      tool_calls: toolCalls,
    })

    // Run read-only tools in parallel while keeping stateful tools sequential,
    // preserving exact `tool_call_id` ordering in `messages` and `stepsLog`.
    const execResults: Array<Awaited<ReturnType<typeof executeAgentTool>>> = new Array(
      toolCalls.length
    )
    const readOnlyTasks: Array<Promise<void>> = []
    const statefulIndices: number[] = []

    for (let i = 0; i < toolCalls.length; i += 1) {
      const call = toolCalls[i]!
      if (READ_ONLY_TOOLS.has(call.function.name)) {
        readOnlyTasks.push(
          executeAgentTool({
            name: call.function.name,
            rawArgs: call.function.arguments ?? "{}",
            storeId,
            deps,
            state,
          }).then((res) => {
            execResults[i] = res
          })
        )
      } else {
        statefulIndices.push(i)
      }
    }

    if (readOnlyTasks.length > 0) {
      await Promise.all(readOnlyTasks)
    }

    for (const i of statefulIndices) {
      const call = toolCalls[i]!
      execResults[i] = await executeAgentTool({
        name: call.function.name,
        rawArgs: call.function.arguments ?? "{}",
        storeId,
        deps,
        state,
      })
    }

    for (let i = 0; i < toolCalls.length; i += 1) {
      const call = toolCalls[i]!
      const exec = execResults[i]!
      stepsLog.push(exec.stepLog)
      messages.push({
        role: "tool",
        tool_call_id: call.id,
        content: JSON.stringify(exec.output),
      })
    }

    if (state.checkpointRequested && state.evaluation) {
      break
    }
  }

  // Safety net: guarantee every PENDING_APPROVAL checkpoint has deterministic numbers
  // even if the model stopped early without calling compose_or_validate_bouquet.
  let evaluation = state.evaluation
  if (!evaluation) {
    const fallbackItems =
      state.items.length > 0
        ? state.items
        : [
            {
              catalogItemId: null,
              customItemName: "Permintaan perlu ditinjau manual",
              qtyPacks: 1,
              isNonCatalog: true,
            },
          ]
    state.items = fallbackItems
    evaluation = await deps.runDomainRules(storeId, {
      orderMode: state.orderMode,
      bouquetSize: "MINI",
      wrappingColor: state.wrappingColor,
      items: fallbackItems,
      pickupDatetime,
    })
    state.evaluation = evaluation
    for (const w of evaluation.warnings) {
      if (!state.warnings.some((e) => e.code === w.code && e.message === w.message)) {
        state.warnings.push(w)
      }
    }
  }

  return {
    state,
    evaluation,
    stepsLog,
    warnings: state.warnings,
    usedFallback,
  }
}
