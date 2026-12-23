import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { ChatCompletion } from "groq-sdk/resources/chat/completions"
import { createGroqAgentClient, type GroqChatTransport } from "../../server/agent/groqClient"
import { runTriage } from "../../server/agent/triage"

function mockJsonClient(payload: string, fallback = false) {
  let count = 0
  const transport: GroqChatTransport = {
    async createCompletion(params): Promise<ChatCompletion> {
      count += 1
      if (fallback && count === 1) {
        throw Object.assign(new Error("rate limited"), { status: 429 })
      }
      return {
        id: "chatcmpl_triage",
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: params.model,
        choices: [
          {
            index: 0,
            finish_reason: "stop",
            logprobs: null,
            message: { role: "assistant", content: payload },
          },
        ],
      }
    },
  }

  return createGroqAgentClient({
    triageModel: "llama-3.1-8b-instant",
    fallbackModel: "openai/gpt-oss-120b",
    transport,
  })
}

describe("runTriage", () => {
  it("classifies FAQ greeting cleanly without order creation", async () => {
    const client = mockJsonClient(
      JSON.stringify({
        classification: "FAQ_GREETING",
        confidence: 0.96,
        detectedIntent: "tanya_jam_buka",
        reason: "Pembeli hanya menanyakan jam operasional toko.",
        isUrgent: false,
      })
    )

    const { result, stepLog, telemetry } = await runTriage(
      "Halo kak, toko buka sampai jam berapa ya?",
      client
    )

    assert.equal(result.classification, "FAQ_GREETING")
    assert.equal(result.confidence, 0.96)
    assert.equal(stepLog.status, "DONE")
    assert.equal(stepLog.stage, "TRIAGE")
    assert.equal(telemetry.usedFallback, false)
  })

  it("classifies custom bouquet order and marks WARNING when fallback used", async () => {
    const client = mockJsonClient(
      JSON.stringify({
        classification: "ORDER_REQUEST",
        confidence: 0.93,
        detectedIntent: "pesan_custom_budget",
        reason: "Pembeli menyebut budget Rp80.000 dan warna wrapping.",
        isUrgent: true,
      }),
      true
    )

    const { result, stepLog, telemetry } = await runTriage(
      "Kak mau buket budget 80k wrapping biru buat besok sore",
      client
    )

    assert.equal(result.classification, "ORDER_REQUEST")
    assert.equal(stepLog.status, "WARNING")
    assert.equal((stepLog.output as { usedFallback?: boolean })?.usedFallback, true)
    assert.equal(telemetry.model, "openai/gpt-oss-120b")
  })
})
