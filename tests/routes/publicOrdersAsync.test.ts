import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { ChatCompletion } from "groq-sdk/resources/chat/completions"
import type { GroqAgentClient } from "../../server/agent/groqClient"
import { createPublicOrdersRouter } from "../../server/routes/publicOrders"
import { createMockDeps } from "../../server/stubs/mockDeps"

function makeCompletion(content: string): ChatCompletion {
  return {
    id: "chatcmpl_pub",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: "openai/gpt-oss-20b",
    choices: [
      {
        index: 0,
        finish_reason: "stop",
        logprobs: null,
        message: { role: "assistant", content },
      },
    ],
  }
}

describe("publicOrders async fast-ack checkout", () => {
  it("returns 201 ANALYZING immediately and updates existing checkpoint in background", async () => {
    const baseDeps = createMockDeps()
    let savedExistingRef: { orderId: string; orderCode: string; agentRunId: string } | undefined
    const deps = {
      ...baseDeps,
      async saveOrderCheckpoint(input: Parameters<typeof baseDeps.saveOrderCheckpoint>[0]) {
        savedExistingRef = input.existingCheckpoint
        return baseDeps.saveOrderCheckpoint(input)
      },
    }

    const slowGroq: GroqAgentClient = {
      async completeJson(req) {
        if (req.stage === "triage") {
          await new Promise((r) => setTimeout(r, 80))
          return {
            data: {
              classification: "ORDER_REQUEST",
              confidence: 0.95,
              detectedIntent: "Pesan buket",
            } as never,
            telemetry: {
              stage: "triage",
              model: "openai/gpt-oss-20b",
              durationMs: 80,
              usedFallback: false,
              attempts: 1,
            },
          }
        }
        return {
          data: { reply: "Halo kak, pesanan sudah kami terima untuk ditinjau." } as never,
          telemetry: {
            stage: "composer",
            model: "openai/gpt-oss-20b",
            durationMs: 10,
            usedFallback: false,
            attempts: 1,
          },
        }
      },
      async completeWithTools() {
        return {
          data: makeCompletion("Draft siap ditinjau."),
          telemetry: {
            stage: "orchestrator",
            model: "openai/gpt-oss-120b",
            durationMs: 10,
            usedFallback: false,
            attempts: 1,
          },
        }
      },
    }

    const bgTasks: Promise<unknown>[] = []
    const app = createPublicOrdersRouter({
      agentDeps: deps,
      groqClient: slowGroq,
      waitUntil: (p) => bgTasks.push(p),
      storeHooks: {
        findStoreIdBySlug: async (slug) => (slug === "arumpuspa-demo" ? "store_demo_01" : null),
        createAnalyzingOrder: async () => ({
          orderId: "ord_fast_1",
          orderCode: "ARP-20261224-FAST",
          agentRunId: "run_fast_1",
        }),
        finalizeFallback: async () => {
          throw new Error("Should not trigger fallback on success")
        },
      },
    })

    const startedAt = Date.now()
    const res = await app.request("/stores/arumpuspa-demo/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Hakim",
        customerEmail: "hakim@example.com",
        pickupDatetime: "2026-12-25T10:00:00+07:00",
        rawMessage: "Mau pesan buket custom nuansa pink budget 80k",
      }),
    })
    const elapsedMs = Date.now() - startedAt

    assert.equal(res.status, 201)
    assert.ok(elapsedMs < 60, `expected non-blocking response, took ${elapsedMs}ms`)
    const body = (await res.json()) as {
      orderCode: string
      status: string
      agentRunId: string
    }
    assert.equal(body.orderCode, "ARP-20261224-FAST")
    assert.equal(body.status, "ANALYZING")
    assert.equal(body.agentRunId, "run_fast_1")

    await Promise.all(bgTasks)
    assert.deepEqual(savedExistingRef, {
      orderId: "ord_fast_1",
      orderCode: "ARP-20261224-FAST",
      agentRunId: "run_fast_1",
    })
  })

  it("finalizes fallback PENDING_APPROVAL if background AI fails", async () => {
    let fallbackReason = ""
    const failingGroq: GroqAgentClient = {
      async completeJson() {
        throw new Error("Groq down")
      },
      async completeWithTools() {
        throw new Error("Groq down")
      },
    }

    const bgTasks: Promise<unknown>[] = []
    const app = createPublicOrdersRouter({
      agentDeps: createMockDeps(),
      groqClient: failingGroq,
      waitUntil: (p) => bgTasks.push(p),
      storeHooks: {
        findStoreIdBySlug: async () => "store_demo_01",
        createAnalyzingOrder: async () => ({
          orderId: "ord_fail_1",
          orderCode: "ARP-20261224-FAIL",
          agentRunId: "run_fail_1",
        }),
        finalizeFallback: async (params) => {
          fallbackReason = params.reasonCode
        },
      },
    })

    const res = await app.request("/stores/arumpuspa-demo/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Rani",
        pickupDatetime: "2026-12-25T10:00:00+07:00",
        rawMessage: "Mau pesan buket rose",
      }),
    })
    assert.equal(res.status, 201)
    await Promise.all(bgTasks)
    assert.equal(fallbackReason, "AI_FALLBACK_MANUAL_REVIEW")
  })
})
