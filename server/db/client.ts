import { createClient, type Client } from "@libsql/client"
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql"
import { getEnv } from "../env"
import * as schema from "./schema"

export type AppDb = LibSQLDatabase<typeof schema>

let libsqlClient: Client | null = null
let drizzleDb: AppDb | null = null

/**
 * Returns the shared Drizzle Turso client. Throws if TURSO_DATABASE_URL is unset
 * so callers never silently query an unintended database.
 */
export function getDb(): AppDb {
  if (drizzleDb) return drizzleDb
  const env = getEnv()
  if (!env.TURSO_DATABASE_URL) {
    throw new Error("TURSO_DATABASE_URL is not configured")
  }
  libsqlClient = createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
  })
  drizzleDb = drizzle(libsqlClient, { schema })
  return drizzleDb
}

export function getLibsqlClient(): Client {
  if (!libsqlClient) {
    getDb()
  }
  if (!libsqlClient) {
    throw new Error("Turso client failed to initialize")
  }
  return libsqlClient
}

/** Checks database connectivity for GET /api/health without leaking secrets. */
export async function checkDbHealth(): Promise<"ok" | "unconfigured" | "error"> {
  const env = getEnv()
  if (!env.TURSO_DATABASE_URL) return "unconfigured"
  try {
    await getLibsqlClient().execute("SELECT 1")
    return "ok"
  } catch {
    return "error"
  }
}
