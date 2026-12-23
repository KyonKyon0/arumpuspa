import { timingSafeEqual } from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import { Hono, type Context } from "hono"
import { ChatIntakeSchema } from "../../shared/schemas"
import type { AgentToolDeps } from "../agent/contracts"
import { GroqAgentError, type GroqAgentClient } from "../agent/groqClient"
import { runAgentIntakePipeline } from "../agent/runner"
import { getEnv } from "../env"

export interface WebhooksRouterOptions {
  deps: AgentToolDeps
  groqClient?: GroqAgentClient
  /**
   * Optional verifier injected when Oscar's `server/middleware/auth.ts` is wired.
   * Must return verified `storeId` from JWT (never from request body).
   */
  verifySellerJwt?: (c: Context) => Promise<{ storeId: string } | null>
  /**
   * Resolves a webhook `storeSlug` to its `storeId` (required for `x-webhook-secret`
   * callers that do not hold a seller JWT session).
   */
  resolveStoreIdBySlug?: (slug: string) => Promise<string | null>
}

function safeCompareSecret(provided: string | undefined, expected: string | undefined): boolean {
  if (!provided || !expected) return false
  const a = Buffer.from(provided)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * Standalone Hono sub-router for `/api/webhooks/*`.
 * Ready to be mounted into Oscar's `server/app.ts` via `app.route("/webhooks", ...)`.
 */
export function createWebhooksRouter(options: WebhooksRouterOptions): Hono {
  const router = new Hono()

  router.post(
    "/chat-intake",
    zValidator("json", ChatIntakeSchema, (result, c) => {
      if (!result.success) {
        return c.json(
          {
            ok: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Pesan minimal 5 karakter dan format input harus valid.",
              details: result.error.flatten().fieldErrors,
            },
          },
          400
        )
      }
      return undefined
    }),
    async (c) => {
      const body = c.req.valid("json")
      const env = getEnv()

      let storeId: string | null = null

      if (options.verifySellerJwt) {
        const seller = await options.verifySellerJwt(c)
        if (seller) {
          storeId = seller.storeId
        }
      }

      if (!storeId) {
        const providedSecret = c.req.header("x-webhook-secret")
        if (safeCompareSecret(providedSecret, env.WEBHOOK_SECRET)) {
          if (!body.storeSlug) {
            return c.json(
              {
                ok: false,
                error: {
                  code: "MISSING_STORE_SLUG",
                  message: "storeSlug wajib diisi untuk panggilan webhook.",
                },
              },
              400
            )
          }
          storeId = options.resolveStoreIdBySlug
            ? await options.resolveStoreIdBySlug(body.storeSlug)
            : null
          if (!storeId) {
            return c.json(
              {
                ok: false,
                error: {
                  code: "STORE_NOT_FOUND",
                  message: "Toko tidak ditemukan.",
                },
              },
              404
            )
          }
        }
      }

      if (!storeId) {
        return c.json(
          {
            ok: false,
            error: {
              code: "UNAUTHORIZED",
              message: "Diperlukan sesi penjual atau header x-webhook-secret yang valid.",
            },
          },
          401
        )
      }

      try {
        const result = await runAgentIntakePipeline(
          {
            storeId,
            source: body.source,
            customerName: body.customerName,
            customerEmail: body.customerEmail,
            customerContact: body.customerContact,
            rawMessage: body.rawMessage,
            pickupDatetime: body.pickupDatetime,
          },
          options.deps,
          options.groqClient
        )
        return c.json(result, 201)
      } catch (error) {
        const isGroq = error instanceof GroqAgentError
        return c.json(
          {
            ok: false,
            error: {
              code: isGroq ? error.code : "AGENT_PIPELINE_FAILED",
              message: isGroq
                ? error.message
                : "Agen AI gagal memproses pesan. Silakan coba lagi.",
            },
          },
          502
        )
      }
    }
  )

  return router
}
