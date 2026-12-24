import crypto from "node:crypto"
import { getEnv } from "../env"

const PAYMENT_DOMAIN_PREFIX = "arumpuspa-payment:"

function resolveSigningSecret(secretOverride?: string): string {
  const raw = secretOverride ?? getEnv().JWT_SECRET
  if (!raw || raw.trim().length < 16) {
    throw new Error("JWT_SECRET belum dikonfigurasi untuk menandatangani token pembayaran.")
  }
  return `${PAYMENT_DOMAIN_PREFIX}${raw.trim()}`
}

export interface PaymentTokenPayload {
  orderCode: string
  orderId: string
  storeId: string
}

/**
 * Generates a deterministic HMAC-SHA256 hex token scoped to a single order
 * (`orderCode` + `orderId` + `storeId`) so payment links cannot be guessed.
 */
export function signPaymentToken(
  payload: PaymentTokenPayload,
  secretOverride?: string
): string {
  const key = resolveSigningSecret(secretOverride)
  const message = `${payload.storeId}:${payload.orderId}:${payload.orderCode}`
  return crypto.createHmac("sha256", key).update(message).digest("hex")
}

/**
 * Verifies an order payment token using constant-time comparison (`timingSafeEqual`).
 */
export function verifyPaymentToken(
  payload: PaymentTokenPayload,
  providedToken: string | undefined | null,
  secretOverride?: string
): boolean {
  if (!providedToken || !/^[a-f0-9]{64}$/i.test(providedToken.trim())) {
    return false
  }
  let expectedHex: string
  try {
    expectedHex = signPaymentToken(payload, secretOverride)
  } catch {
    return false
  }
  const actual = Buffer.from(providedToken.trim().toLowerCase(), "hex")
  const expected = Buffer.from(expectedHex.toLowerCase(), "hex")
  if (actual.length !== expected.length) return false
  return crypto.timingSafeEqual(actual, expected)
}

/**
 * Builds the full frontend URL for the ADR-002 simulated QR payment page.
 */
export function buildPaymentSimulationUrl(
  payload: PaymentTokenPayload,
  options?: { baseUrl?: string; secretOverride?: string }
): string {
  const baseUrl = (options?.baseUrl ?? getEnv().APP_BASE_URL).replace(/\/+$/, "")
  const token = signPaymentToken(payload, options?.secretOverride)
  return `${baseUrl}/bayar/${encodeURIComponent(payload.orderCode)}?token=${encodeURIComponent(token)}`
}

/**
 * Safe variant that returns `null` when `JWT_SECRET` is missing (e.g. isolated unit tests).
 */
export function tryBuildPaymentSimulationUrl(
  payload: PaymentTokenPayload,
  options?: { baseUrl?: string; secretOverride?: string }
): string | null {
  try {
    return buildPaymentSimulationUrl(payload, options)
  } catch {
    return null
  }
}
