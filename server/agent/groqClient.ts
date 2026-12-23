import Groq from "groq-sdk"
import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "groq-sdk/resources/chat/completions"
import type { z } from "zod"
import { getEnv } from "../env"
import type { AgentStage, AgentTelemetry } from "./contracts"

const DEFAULT_TIMEOUT_MS = 15_000

export type GroqErrorCode =
  | "GROQ_MISSING_KEY"
  | "GROQ_TIMEOUT"
  | "GROQ_RATE_LIMIT"
  | "GROQ_INVALID_JSON"
  | "GROQ_SCHEMA_INVALID"
  | "GROQ_REQUEST_FAILED"

/**
 * Typed error raised by the Groq client wrapper. Messages are safe for API logs
 * and never include API keys or raw Authorization headers.
 */
export class GroqAgentError extends Error {
  readonly code: GroqErrorCode
  readonly stage: AgentStage
  readonly status?: number
  readonly retryable: boolean

  constructor(
    code: GroqErrorCode,
    message: string,
    stage: AgentStage,
    options?: { status?: number; retryable?: boolean; cause?: unknown }
  ) {
    super(message, options?.cause ? { cause: options.cause } : undefined)
    this.name = "GroqAgentError"
    this.code = code
    this.stage = stage
    this.status = options?.status
    this.retryable = options?.retryable ?? true
  }
}

export interface GroqChatTransport {
  createCompletion(
    params: ChatCompletionCreateParamsNonStreaming,
    timeoutMs: number
  ): Promise<ChatCompletion>
}

export interface GroqClientConfig {
  apiKey?: string
  triageModel: string
  orchestratorModel: string
  fallbackModel: string
  composerModel: string
  timeoutMs: number
  transport?: GroqChatTransport
}

export interface StructuredJsonRequest<T extends z.ZodTypeAny> {
  stage: AgentStage
  messages: ChatCompletionMessageParam[]
  schema: T
  temperature?: number
  maxTokens?: number
}

export interface ToolCompletionRequest {
  stage: AgentStage
  messages: ChatCompletionMessageParam[]
  tools: ChatCompletionTool[]
  toolChoice?: ChatCompletionCreateParamsNonStreaming["tool_choice"]
  temperature?: number
  maxTokens?: number
}

export interface GroqCallResult<T> {
  data: T
  telemetry: AgentTelemetry
}

function getStagePrimaryModel(config: GroqClientConfig, stage: AgentStage): string {
  switch (stage) {
    case "triage":
      return config.triageModel
    case "orchestrator":
      return config.orchestratorModel
    case "composer":
      return config.composerModel
  }
}

function createDefaultTransport(apiKey: string): GroqChatTransport {
  const sdk = new Groq({ apiKey })
  return {
    createCompletion(params, timeoutMs) {
      return sdk.chat.completions.create(params, { timeout: timeoutMs })
    },
  }
}

function classifyError(error: unknown, stage: AgentStage): GroqAgentError {
  if (error instanceof GroqAgentError) return error

  const errObj = error as { status?: unknown; name?: unknown; message?: unknown } | null
  const status = typeof errObj?.status === "number" ? errObj.status : undefined
  const name = typeof errObj?.name === "string" ? errObj.name : ""
  const message = typeof errObj?.message === "string" ? errObj.message : "Groq request failed"

  if (status === 429) {
    return new GroqAgentError("GROQ_RATE_LIMIT", "Groq API rate limit tercapai.", stage, {
      status,
      retryable: true,
      cause: error,
    })
  }
  if (name === "APIConnectionTimeoutError" || name === "AbortError" || /timeout/i.test(message)) {
    return new GroqAgentError("GROQ_TIMEOUT", "Permintaan ke Groq API melewati batas waktu.", stage, {
      status,
      retryable: true,
      cause: error,
    })
  }
  // Authentication failures won't succeed on the fallback model with the same key.
  if (status === 401 || status === 403) {
    return new GroqAgentError(
      "GROQ_REQUEST_FAILED",
      "Autentikasi Groq API gagal. Periksa GROQ_API_KEY di .env.",
      stage,
      { status, retryable: false, cause: error }
    )
  }

  return new GroqAgentError("GROQ_REQUEST_FAILED", "Gagal memanggil model Groq.", stage, {
    status,
    retryable: true,
    cause: error,
  })
}

function parseJsonContent<T extends z.ZodTypeAny>(
  content: string | null | undefined,
  schema: T,
  stage: AgentStage
): z.infer<T> {
  if (!content || !content.trim()) {
    throw new GroqAgentError("GROQ_INVALID_JSON", "Model tidak mengembalikan konten JSON.", stage)
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch (cause) {
    throw new GroqAgentError(
      "GROQ_INVALID_JSON",
      "Output JSON dari model tidak dapat diparse.",
      stage,
      { cause }
    )
  }

  const validated = schema.safeParse(parsed)
  if (!validated.success) {
    throw new GroqAgentError(
      "GROQ_SCHEMA_INVALID",
      "Output JSON dari model tidak sesuai skema yang diharapkan.",
      stage,
      { cause: validated.error }
    )
  }
  return validated.data
}

/**
 * Resolves runtime Groq client config from validated environment variables.
 * Never logs or exposes the API key value.
 */
export function buildGroqConfigFromEnv(overrides?: Partial<GroqClientConfig>): GroqClientConfig {
  const env = getEnv()
  return {
    apiKey: overrides?.apiKey ?? env.GROQ_API_KEY,
    triageModel: overrides?.triageModel ?? env.GROQ_MODEL_TRIAGE,
    orchestratorModel: overrides?.orchestratorModel ?? env.GROQ_MODEL_ORCHESTRATOR,
    fallbackModel: overrides?.fallbackModel ?? env.GROQ_MODEL_FALLBACK,
    composerModel: overrides?.composerModel ?? env.GROQ_MODEL_COMPOSER,
    timeoutMs: overrides?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    transport: overrides?.transport,
  }
}

export interface GroqAgentClient {
  completeJson<T extends z.ZodTypeAny>(
    request: StructuredJsonRequest<T>
  ): Promise<GroqCallResult<z.infer<T>>>
  completeWithTools(
    request: ToolCompletionRequest
  ): Promise<GroqCallResult<ChatCompletion>>
}

/**
 * Creates a 3-stage Groq multi-model client with 15s timeout and automatic
 * single retry onto `GROQ_MODEL_FALLBACK`. Sets `parallel_tool_calls: false`
 * whenever the fallback model handles tool calls (per docs/06-spec.md §1).
 */
export function createGroqAgentClient(overrides?: Partial<GroqClientConfig>): GroqAgentClient {
  const config = buildGroqConfigFromEnv(overrides)
  let transport: GroqChatTransport | null = config.transport ?? null

  function getTransport(stage: AgentStage): GroqChatTransport {
    if (transport) return transport
    if (!config.apiKey || !config.apiKey.trim()) {
      throw new GroqAgentError(
        "GROQ_MISSING_KEY",
        "GROQ_API_KEY belum dikonfigurasi di environment server.",
        stage,
        { retryable: false }
      )
    }
    transport = createDefaultTransport(config.apiKey)
    return transport
  }

  async function runWithFallback<T>(
    stage: AgentStage,
    execute: (model: string, usingFallback: boolean) => Promise<T>
  ): Promise<GroqCallResult<T>> {
    const primaryModel = getStagePrimaryModel(config, stage)
    const fallbackModel = config.fallbackModel
    const startedAt = Date.now()
    let primaryError: GroqAgentError | undefined

    try {
      const data = await execute(primaryModel, false)
      return {
        data,
        telemetry: {
          stage,
          model: primaryModel,
          usedFallback: false,
          durationMs: Date.now() - startedAt,
          attempts: 1,
        },
      }
    } catch (error) {
      primaryError = classifyError(error, stage)
      if (!primaryError.retryable || fallbackModel === primaryModel) {
        throw primaryError
      }
    }

    try {
      const data = await execute(fallbackModel, true)
      return {
        data,
        telemetry: {
          stage,
          model: fallbackModel,
          usedFallback: true,
          durationMs: Date.now() - startedAt,
          attempts: 2,
          primaryErrorCode: primaryError.code,
        },
      }
    } catch (fallbackErr) {
      throw classifyError(fallbackErr, stage)
    }
  }

  return {
    completeJson(request) {
      return runWithFallback(request.stage, async (model) => {
        const client = getTransport(request.stage)
        const completion = await client.createCompletion(
          {
            model,
            messages: request.messages,
            response_format: { type: "json_object" },
            temperature: request.temperature ?? 0,
            max_tokens: request.maxTokens ?? 600,
          },
          config.timeoutMs
        )
        const content = completion.choices[0]?.message?.content
        return parseJsonContent(content, request.schema, request.stage)
      })
    },

    completeWithTools(request) {
      return runWithFallback(request.stage, async (model, usingFallback) => {
        const client = getTransport(request.stage)
        const params: ChatCompletionCreateParamsNonStreaming = {
          model,
          messages: request.messages,
          tools: request.tools,
          tool_choice: request.toolChoice ?? "auto",
          temperature: request.temperature ?? 0.1,
          max_tokens: request.maxTokens ?? 1200,
          ...(usingFallback ? { parallel_tool_calls: false } : {}),
        }
        return client.createCompletion(params, config.timeoutMs)
      })
    },
  }
}
