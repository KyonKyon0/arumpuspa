import type { OrderSource } from "../../shared/schemas"
import { composeFaqReply, composeOrderReply } from "./composer"
import type { AgentStepLog, AgentToolDeps, AgentWarning } from "./contracts"
import { createGroqAgentClient, type GroqAgentClient } from "./groqClient"
import { runOrchestrator } from "./orchestrator"
import { runTriage } from "./triage"

export interface RunAgentIntakeInput {
  existingCheckpoint?: {
    orderId: string
    orderCode: string
    agentRunId: string
  }
  storeId: string
  source: OrderSource
  customerName?: string
  customerEmail?: string
  customerContact?: string
  rawMessage: string
  pickupDatetime?: string
}

/**
 * Matches frontend `ChatIntakeResponse` in `src/api/types.ts`.
 */
export interface AgentIntakeResponse {
  classification: "ORDER_REQUEST" | "FAQ_GREETING"
  orderId?: string
  orderCode?: string
  agentRunId: string
  status: "FAQ_CLOSED" | "PENDING_APPROVAL"
  steps: AgentStepLog[]
  warnings: AgentWarning[]
  proposedReply: string
}

function defaultPickupIso(): string {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  tomorrow.setUTCHours(3, 0, 0, 0) // 10:00 WIB default
  return tomorrow.toISOString()
}

/**
 * Executes the full 3-stage Arumpuspa agent pipeline:
 * Stage 1 (Triage) -> Stage 2 (Adaptive Orchestrator Tools) -> Stage 3 (Composer)
 * -> HITL Checkpoint (`PENDING_APPROVAL` or `FAQ_CLOSED` with zero orders).
 */
export async function runAgentIntakePipeline(
  input: RunAgentIntakeInput,
  deps: AgentToolDeps,
  clientOverride?: GroqAgentClient
): Promise<AgentIntakeResponse> {
  const client = clientOverride ?? createGroqAgentClient()
  const store = await deps.getStoreProfile(input.storeId)
  const steps: AgentStepLog[] = []

  // Stage 1: Fast Triage
  const triage = await runTriage(input.rawMessage, client)
  steps.push(triage.stepLog)

  if (triage.result.classification === "FAQ_GREETING") {
    const faq = await composeFaqReply({
      storeName: store.name,
      rawMessage: input.rawMessage,
      detectedIntent: triage.result.detectedIntent,
      client,
    })
    steps.push(faq.stepLog)

    return {
      classification: "FAQ_GREETING",
      agentRunId: `run_faq_${Date.now()}`,
      status: "FAQ_CLOSED",
      steps,
      warnings: [],
      proposedReply: faq.reply,
    }
  }

  // Stage 2: Reasoning & Deterministic Tool Loop
  const pickupDatetime = input.pickupDatetime?.trim() || defaultPickupIso()
  const orch = await runOrchestrator({
    storeId: input.storeId,
    rawMessage: input.rawMessage,
    pickupDatetime,
    deps,
    client,
  })
  steps.push(...orch.stepsLog)

  // Stage 3: Human-sounding Bahasa Indonesia reply draft (numbers strictly from evaluation)
  const customerName = input.customerName?.trim() || "Kak"
  const replyRes = await composeOrderReply({
    storeName: store.name,
    customerName,
    wrappingColor: orch.state.wrappingColor,
    evaluation: orch.evaluation,
    warnings: orch.warnings,
    client,
  })
  steps.push(replyRes.stepLog)

  // Persist HITL checkpoint ONLY (never deducts stock, slots, or ledger)
  const checkpoint = await deps.saveOrderCheckpoint({
    ...(input.existingCheckpoint ? { existingCheckpoint: input.existingCheckpoint } : {}),
    storeId: input.storeId,
    orderMode: orch.state.orderMode,
    source: input.source,
    customerName,
    customerEmail: input.customerEmail?.trim() || undefined,
    customerContact: input.customerContact?.trim() || undefined,
    rawChatText: input.rawMessage.trim(),
    wrappingColor: orch.state.wrappingColor,
    cardText: orch.state.cardText,
    pickupDatetime,
    items: orch.state.items,
    evaluation: orch.evaluation,
    proposedReply: replyRes.reply,
    intent: triage.result,
    stepsLog: steps,
    warnings: orch.warnings,
  })

  return {
    classification: "ORDER_REQUEST",
    orderId: checkpoint.orderId,
    orderCode: checkpoint.orderCode,
    agentRunId: checkpoint.agentRunId,
    status: "PENDING_APPROVAL",
    steps,
    warnings: orch.warnings,
    proposedReply: replyRes.reply,
  }
}
