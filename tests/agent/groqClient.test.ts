import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
} from "groq-sdk/resources/chat/completions"
import { z } from "zod"
import {
  createGroqAgentClient,
  GroqAgentError,
  type GroqChatTransport,
} from "../../server/agent/groqClient"

function makeCompletion(model: string, content: string): ChatCompletion {
  return {
    id: "chatcmpl_test",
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

const SimpleSchema = z.object({ ok: z.boolean(), label: z.string() })

describe("createGroqAgentClient", () => {
  it("returns validated JSON telemetry from primary model", async () => {
    const calls: ChatCompletionCreateParamsNonStreaming[] = []
    const transport: GroqChatTransport = {
      async createCompletion(params) {
        calls.push(params)
        return makeCompletion(params.model, '{"ok":true,"label":"order"}')
      },
    }

    const client = createGroqAgentClient({
      triageModel: "llama-3.1-8b-instant",
      fallbackModel: "openai/gpt-oss-120b",
      transport,
    })

    const res = await client.completeJson({
      stage: "triage",
      messages: [{ role: "user", content: "Mau pesan buket rose" }],
      schema: SimpleSchema,
    })

    assert.deepEqual(res.data, { ok: true, label: "order" })
    assert.equal(res.telemetry.model, "llama-3.1-8b-instant")
    assert.equal(res.telemetry.usedFallback, false)
    assert.equal(res.telemetry.attempts, 1)
    assert.equal(calls.length, 1)
  })

  it("retries with fallback model on 429 rate limit", async () => {
    const modelsTried: string[] = []
    const transport: GroqChatTransport = {
      async createCompletion(params) {
        modelsTried.push(params.model)
        if (modelsTried.length === 1) {
          throw Object.assign(new Error("Rate limit exceeded"), { status: 429 })
        }
        return makeCompletion(params.model, '{"ok":true,"label":"recovered"}')
      },
    }

    const client = createGroqAgentClient({
      triageModel: "llama-3.1-8b-instant",
      fallbackModel: "openai/gpt-oss-120b",
      transport,
    })

    const res = await client.completeJson({
      stage: "triage",
      messages: [{ role: "user", content: "test" }],
      schema: SimpleSchema,
    })

    assert.deepEqual(modelsTried, ["llama-3.1-8b-instant", "openai/gpt-oss-120b"])
    assert.equal(res.telemetry.usedFallback, true)
    assert.equal(res.telemetry.attempts, 2)
    assert.equal(res.telemetry.primaryErrorCode, "GROQ_RATE_LIMIT")
  })

  it("retries with fallback model when primary returns invalid JSON", async () => {
    let attempt = 0
    const transport: GroqChatTransport = {
      async createCompletion(params) {
        attempt += 1
        if (attempt === 1) return makeCompletion(params.model, "not-valid-json")
        return makeCompletion(params.model, '{"ok":true,"label":"fixed"}')
      },
    }

    const client = createGroqAgentClient({
      triageModel: "llama-3.1-8b-instant",
      fallbackModel: "openai/gpt-oss-120b",
      transport,
    })

    const res = await client.completeJson({
      stage: "triage",
      messages: [{ role: "user", content: "test" }],
      schema: SimpleSchema,
    })

    assert.equal(res.data.label, "fixed")
    assert.equal(res.telemetry.usedFallback, true)
    assert.equal(res.telemetry.primaryErrorCode, "GROQ_INVALID_JSON")
  })

  it("sets parallel_tool_calls: false on fallback orchestrator call", async () => {
    const calls: ChatCompletionCreateParamsNonStreaming[] = []
    const transport: GroqChatTransport = {
      async createCompletion(params) {
        calls.push(params)
        if (calls.length === 1) {
          throw Object.assign(new Error("Request timeout"), { name: "APIConnectionTimeoutError" })
        }
        return makeCompletion(params.model, "done")
      },
    }

    const client = createGroqAgentClient({
      orchestratorModel: "llama-3.3-70b-versatile",
      fallbackModel: "openai/gpt-oss-120b",
      transport,
    })

    const res = await client.completeWithTools({
      stage: "orchestrator",
      messages: [{ role: "user", content: "Cek stok rose" }],
      tools: [
        {
          type: "function",
          function: {
            name: "check_catalog",
            description: "Check catalog",
            parameters: { type: "object", properties: {} },
          },
        },
      ],
    })

    assert.equal(calls.length, 2)
    assert.equal(calls[0]?.parallel_tool_calls, undefined)
    assert.equal(calls[1]?.model, "openai/gpt-oss-120b")
    assert.equal(calls[1]?.parallel_tool_calls, false)
    assert.equal(res.telemetry.usedFallback, true)
    assert.equal(res.telemetry.primaryErrorCode, "GROQ_TIMEOUT")
  })

  it("throws GROQ_MISSING_KEY without leaking secrets when API key is missing", async () => {
    const previous = process.env.GROQ_API_KEY
    delete process.env.GROQ_API_KEY

    try {
      const client = createGroqAgentClient({ apiKey: "" })
      await assert.rejects(
        () =>
          client.completeJson({
            stage: "triage",
            messages: [{ role: "user", content: "halo" }],
            schema: SimpleSchema,
          }),
        (err: unknown) => err instanceof GroqAgentError && err.code === "GROQ_MISSING_KEY"
      )
    } finally {
      if (previous !== undefined) process.env.GROQ_API_KEY = previous
    }
  })

  it("does not retry auth 401 failures on fallback model", async () => {
    let calls = 0
    const transport: GroqChatTransport = {
      async createCompletion() {
        calls += 1
        throw Object.assign(new Error("Invalid API key"), { status: 401 })
      },
    }

    const client = createGroqAgentClient({
      triageModel: "llama-3.1-8b-instant",
      fallbackModel: "openai/gpt-oss-120b",
      transport,
    })

    await assert.rejects(
      () =>
        client.completeJson({
          stage: "triage",
          messages: [{ role: "user", content: "halo" }],
          schema: SimpleSchema,
        }),
      (err: unknown) =>
        err instanceof GroqAgentError &&
        err.code === "GROQ_REQUEST_FAILED" &&
        err.status === 401 &&
        err.retryable === false
    )
    assert.equal(calls, 1)
  })
})
