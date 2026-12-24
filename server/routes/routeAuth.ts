import type { Context } from "hono"

export type SellerJwtVerifier = (c: Context) => Promise<{ storeId: string } | null>

/**
 * Extracts the verified tenant `storeId` from the request session, or returns
 * a standard `401 UNAUTHORIZED` JSON response when unauthenticated.
 */
export async function requireStoreId(
  c: Context,
  verifySellerJwt: SellerJwtVerifier
): Promise<string | Response> {
  const session = await verifySellerJwt(c)
  if (!session?.storeId) {
    return c.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Diperlukan sesi penjual yang valid.",
        },
      },
      401
    )
  }
  return session.storeId
}
