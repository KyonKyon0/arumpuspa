import { z } from "zod"

const EnvSchema = z.object({
  JWT_SECRET: z.string().min(16).optional(),
  WEBHOOK_SECRET: z.string().optional(),
  APP_BASE_URL: z.string().url().default("http://localhost:5173"),
  API_PORT: z.coerce.number().int().positive().default(8787),

  TURSO_DATABASE_URL: z.string().min(1).optional(),
  TURSO_AUTH_TOKEN: z.string().optional(),

  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL_TRIAGE: z.string().default("llama-3.1-8b-instant"),
  GROQ_MODEL_ORCHESTRATOR: z.string().default("llama-3.3-70b-versatile"),
  GROQ_MODEL_FALLBACK: z.string().default("openai/gpt-oss-120b"),
  GROQ_MODEL_COMPOSER: z.string().default("llama-3.1-8b-instant"),

  IMAGEKIT_PRIVATE_KEY: z.string().optional(),
  IMAGEKIT_URL_ENDPOINT: z.string().url().optional(),

  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().optional(),
})

export type AppEnv = z.infer<typeof EnvSchema>

let cachedEnv: AppEnv | null = null

/**
 * Parses process.env once with Zod. Missing optional integration keys do not
 * crash import time so health checks and isolated unit tests can still run.
 */
export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv
  cachedEnv = EnvSchema.parse(process.env)
  return cachedEnv
}

/** Clears cached env (useful in unit tests mutating process.env). */
export function resetEnvCache(): void {
  cachedEnv = null
}
