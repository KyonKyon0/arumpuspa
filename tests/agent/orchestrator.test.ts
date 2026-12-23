import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { ChatCompletion } from "groq-sdk/resources/chat/completions"
import {
  createGroqAgentClient,
  type GroqChatTransport,
} from "../../server/agent/groqClient"
import { runAgentIntakePipeline } from "../../server/agent/runner"
import { createWebhooksRouter } from "../../server/routes/webhooks"
import { createMockDeps, MOCK_STORE_PROFILE } from "../../server/stubs/mockDeps"
import { resetEnvCache } from "../../server/env"

function jsonCompletion(model: string, content: string): ChatCompletion {
  return {
    id: "cmp_test",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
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

function toolCompletion(
  model: string,
  calls: Array<{ id: string; name: string; args: Record<string, unknown> }>
): ChatCompletion {
  return {
    id: "cmp_tool",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [
      {
        index: 0,
        finish_reason: "tool_calls",
        logprobs: null,
        message: {
          role: "assistant",
          content: null,
          tool_calls: calls.map((c) => ({
            id: c.id,
            type: "function",
            function: { name: c.name, arguments: JSON.stringify(c.args) },
          })),
        },
      },
    ],
  }
}

describe("3-stage agent pipeline & webhooks (TS-04..TS-08, TS-12)", () => {
  it("TS-04: stops FAQ_GREETING at FAQ_CLOSED without saving any order", async () => {
    const deps = createMockDeps()
    const replies = [
      JSON.stringify({
        classification: "FAQ_GREETING",
        confidence: 0.98,
        detectedIntent: "tanya_jam_buka",
        reason: "Pertanyaan jam buka umum.",
      }),
      JSON.stringify({ reply: "Halo Kak! Toko buka pukul 09.00-20.00 WIB." }),
    ]
    const client = createGroqAgentClient({
      triageModel: "openai/gpt-oss-20b",
      composerModel: "openai/gpt-oss-20b",
      fallbackModel: "qwen/qwen3.8-27b",
      transport: {
        async createCompletion(params) {
          return jsonCompletion(params.model, replies.shift() ?? "{}")
        },
      },
    })

    const res = await runAgentIntakePipeline(
      {
        storeId: MOCK_STORE_PROFILE.id,
        source: "WEB_PASTE",
        rawMessage: "Halo kak, toko buka sampai jam berapa ya?",
      },
      deps,
      client
    )

    assert.equal(res.classification, "FAQ_GREETING")
    assert.equal(res.status, "FAQ_CLOSED")
    assert.equal(res.orderId, undefined)
    assert.equal(deps.savedCheckpoints.length, 0)
    assert.equal(res.steps[0]?.stage, "TRIAGE")
    assert.equal(res.steps[1]?.stage, "COMPOSER")
  })

  it("TS-05: computes Custom Budget 80k deterministically and saves PENDING_APPROVAL", async () => {
    const deps = createMockDeps()
    let step = 0
    const transport: GroqChatTransport = {
      async createCompletion(params) {
        step += 1
        if (step === 1) {
          return jsonCompletion(
            params.model,
            JSON.stringify({
              classification: "ORDER_REQUEST",
              confidence: 0.95,
              detectedIntent: "pesan_custom_budget",
              reason: "Permintaan custom budget 80k",
            })
          )
        }
        if (step === 2) {
          return toolCompletion(params.model, [
            {
              id: "t1",
              name: "compose_or_validate_bouquet",
              args: {
                orderMode: "CUSTOM_BUDGET",
                bouquetSize: "MEDIUM",
                budgetMax: 80000,
                wrappingColor: "biru",
                items: [
                  { catalogItemId: "cat_lily_blue", qtyPacks: 2, isNonCatalog: false },
                  { catalogItemId: "cat_fmn", qtyPacks: 1, isNonCatalog: false },
                ],
              },
            },
            {
              id: "t2",
              name: "check_craft_time_and_slots",
              args: { slotDate: "2026-12-24", estimatedCraftMinutes: 52 },
            },
            {
              id: "t3",
              name: "create_approval_checkpoint",
              args: { orderMode: "CUSTOM_BUDGET", wrappingColor: "biru", cardText: "Selamat Wisuda!" },
            },
          ])
        }
        return jsonCompletion(
          params.model,
          JSON.stringify({ reply: "Halo Kak Nadia, estimasi buketnya Rp70.000, sedang ditinjau penjual ya." })
        )
      },
    }

    const client = createGroqAgentClient({
      triageModel: "openai/gpt-oss-20b",
      orchestratorModel: "openai/gpt-oss-120b",
      composerModel: "openai/gpt-oss-20b",
      fallbackModel: "qwen/qwen3.8-27b",
      transport,
    })

    const res = await runAgentIntakePipeline(
      {
        storeId: MOCK_STORE_PROFILE.id,
        source: "SIMULATOR",
        customerName: "Nadia",
        rawMessage: "Kak mau custom budget 80k wrapping biru besok",
        pickupDatetime: "2026-12-24T10:00:00+07:00",
      },
      deps,
      client
    )

    assert.equal(res.classification, "ORDER_REQUEST")
    assert.equal(res.status, "PENDING_APPROVAL")
    assert.equal(deps.savedCheckpoints.length, 1)
    const cp = deps.savedCheckpoints[0]!
    // 2x18k + 1x9k = 45k flowers + 25k medium service fee = 70k (<= 80k)
    assert.equal(cp.evaluation.totalPrice, 70_000)
    assert.equal(cp.evaluation.wrappingSheetsNeeded, 2.5)
    assert.equal(cp.evaluation.serviceMaterialCost, 7_500)
    assert.equal(cp.evaluation.overheadFee, 2_500)
  })

  it("TS-06 & TS-07 & TS-08: flags low margin, min 2 flowers, 4 stems/pack, and non-catalog lock", async () => {
    const deps = createMockDeps()

    const crochet = await deps.runDomainRules(MOCK_STORE_PROFILE.id, {
      orderMode: "PACKAGE",
      bouquetSize: "MINI",
      budgetMax: 50_000,
      wrappingColor: "pink",
      items: [{ catalogItemId: "cat_rose", qtyPacks: 2, isNonCatalog: false }],
    })
    assert.equal(crochet.warnings.some((w) => w.code === "LOW_MARGIN"), true)
    assert.equal(crochet.warnings.some((w) => w.code === "LOW_STOCK_AFTER_ORDER"), true)

    const pinkShortage = await deps.runDomainRules(MOCK_STORE_PROFILE.id, {
      orderMode: "PACKAGE",
      bouquetSize: "MEDIUM",
      budgetMax: 50_000,
      wrappingColor: "pink",
      items: [{ catalogItemId: "cat_rose", qtyPacks: 4, isNonCatalog: false }],
    })
    assert.equal(pinkShortage.stockShortages.some((s) => s.materialId === "mat_wrap_pink"), true)

    const oneFlower = await deps.runDomainRules(MOCK_STORE_PROFILE.id, {
      orderMode: "CUSTOM_ITEM",
      bouquetSize: "MINI",
      items: [{ catalogItemId: "cat_lily_blue", qtyPacks: 1, isNonCatalog: false }],
    })
    assert.equal(oneFlower.warnings.some((w) => w.code === "MIN_CUSTOM_FLOWERS"), true)

    const nonCat = await deps.runDomainRules(MOCK_STORE_PROFILE.id, {
      orderMode: "CUSTOM_ITEM",
      bouquetSize: "MEDIUM",
      items: [
        { catalogItemId: null, customItemName: "Anggrek Ungu", qtyPacks: 1, isNonCatalog: true },
        { catalogItemId: "cat_fmn", qtyPacks: 1, isNonCatalog: false },
      ],
    })
    assert.equal(nonCat.hasNonCatalogLock, true)
    assert.equal(nonCat.warnings.some((w) => w.code === "NON_CATALOG_LOCK"), true)
  })

  it("TS-12 & webhooks: guards auth (401), validates short chat (400), and returns 502 on total LLM failure", async () => {
    const prevSecret = process.env.WEBHOOK_SECRET
    process.env.WEBHOOK_SECRET = "test-webhook-secret-123"
    resetEnvCache()
    const deps = createMockDeps()
    const failingClient = createGroqAgentClient({
      triageModel: "primary-model",
      fallbackModel: "fallback-model",
      transport: {
        async createCompletion() {
          throw Object.assign(new Error("boom"), { status: 503 })
        },
      },
    })

    const app = createWebhooksRouter({
      deps,
      groqClient: failingClient,
      resolveStoreIdBySlug: async (slug) => (slug === "arumpuspa-demo" ? MOCK_STORE_PROFILE.id : null),
    })

    try {
      const noAuth = await app.request("/chat-intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "WEBHOOK_N8N", rawMessage: "Mau pesan buket rose" }),
      })
      assert.equal(noAuth.status, 401)

      const shortMsg = await app.request("/chat-intake", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-webhook-secret": "test-webhook-secret-123",
        },
        body: JSON.stringify({ source: "WEBHOOK_N8N", storeSlug: "arumpuspa-demo", rawMessage: "hi" }),
      })
      assert.equal(shortMsg.status, 400)

      const llmDown = await app.request("/chat-intake", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-webhook-secret": "test-webhook-secret-123",
        },
        body: JSON.stringify({
          source: "WEBHOOK_N8N",
          storeSlug: "arumpuspa-demo",
          rawMessage: "Kak mau pesan buket budget 80k biru",
        }),
      })
      assert.equal(llmDown.status, 502)
      const body = (await llmDown.json()) as { ok: boolean; error: { code: string } }
      assert.equal(body.ok, false)
      assert.equal(body.error.code, "GROQ_REQUEST_FAILED")
    } finally {
      if (prevSecret === undefined) delete process.env.WEBHOOK_SECRET
      else process.env.WEBHOOK_SECRET = prevSecret
      resetEnvCache()
    }
  })
})
