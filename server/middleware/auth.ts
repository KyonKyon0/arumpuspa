import type { Context, Next } from "hono"
import { sign, verify } from "hono/jwt"
import type { UserRole } from "../../shared/schemas"
import { getEnv } from "../env"

export interface SessionClaims {
  sub: string
  storeId: string
  email: string
  role: UserRole
  exp: number
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

function getJwtSecret(): string {
  const secret = getEnv().JWT_SECRET
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET is not configured")
  }
  return secret
}

/** Issues a signed HS256 JWT containing storeId strictly inside verified claims. */
export async function signSessionToken(payload: {
  userId: string
  storeId: string
  email: string
  role: UserRole
}): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  return sign(
    {
      sub: payload.userId,
      storeId: payload.storeId,
      email: payload.email,
      role: payload.role,
      exp,
    },
    getJwtSecret(),
    "HS256"
  )
}

/**
 * Extracts and verifies a Bearer JWT from the Authorization header.
 * Returns null if absent, malformed, or invalid.
 */
export async function tryVerifySellerJwt(c: Context): Promise<SessionClaims | null> {
  const authHeader = c.req.header("authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null
  const token = authHeader.slice(7).trim()
  if (!token) return null

  try {
    const decoded = (await verify(token, getJwtSecret(), "HS256")) as Record<string, unknown>
    if (
      typeof decoded.sub !== "string" ||
      typeof decoded.storeId !== "string" ||
      typeof decoded.email !== "string" ||
      (decoded.role !== "SELLER" && decoded.role !== "DEMO") ||
      typeof decoded.exp !== "number"
    ) {
      return null
    }
    return {
      sub: decoded.sub,
      storeId: decoded.storeId,
      email: decoded.email,
      role: decoded.role,
      exp: decoded.exp,
    }
  } catch {
    return null
  }
}

/** Hono middleware enforcing a valid seller JWT and attaching `session` to context. */
export async function requireSellerAuth(c: Context, next: Next): Promise<Response | void> {
  const session = await tryVerifySellerJwt(c)
  if (!session) {
    return c.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.",
        },
      },
      401
    )
  }
  c.set("session", session)
  await next()
}

export function getSession(c: Context): SessionClaims {
  return c.get("session") as SessionClaims
}
