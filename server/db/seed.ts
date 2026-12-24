import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import { fileURLToPath } from "node:url"
import path from "node:path"
import fs from "node:fs"
import { seedStoreDefaults } from "./autoSeed"
import { getDb, type AppDb } from "./client"
import {
  agentRuns,
  catalogItems,
  ledgerEntries,
  materials,
  orders,
  productionSlots,
  restockDrafts,
  stores,
  users,
} from "./schema"

export const DEMO_STORE_ID = "store_demo_01"
export const DEMO_STORE_SLUG = "arumpuspa-demo"
export const DEMO_USER_ID = "user_demo_01"
export const DEMO_USER_EMAIL = "demo@arumpuspa.example"
const DEMO_DEFAULT_PASSWORD = "demo-arumpuspa-change-me"

/** Ensures the synthetic demo store & demo seller account exist idempotently. */
export async function ensureDemoStore(db: AppDb): Promise<void> {
  await db
    .insert(stores)
    .values({
      id: DEMO_STORE_ID,
      slug: DEMO_STORE_SLUG,
      name: "Arumpuspa Studio (Demo)",
      isDemo: 1,
      dailyCapacityDefault: 5,
      dailyMinutesDefault: 240,
      targetMarginPct: 40.0,
    })
    .onConflictDoNothing()

  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, DEMO_USER_ID))
    .limit(1)

  if (existingUser.length === 0) {
    const passwordHash = await bcrypt.hash(DEMO_DEFAULT_PASSWORD, 10)
    await db
      .insert(users)
      .values({
        id: DEMO_USER_ID,
        storeId: DEMO_STORE_ID,
        email: DEMO_USER_EMAIL,
        passwordHash,
        name: "Pemilik Demo Arumpuspa",
        role: "DEMO",
      })
      .onConflictDoNothing()
  }

  await seedStoreDefaults(db, DEMO_STORE_ID)
}

/**
 * Resets ONLY a verified demo store's operational data back to clean synthetic
 * defaults. Throws if called against a non-demo store.
 */
export async function resetDemoStore(db: AppDb, storeId: string): Promise<string> {
  const [store] = await db
    .select({ id: stores.id, isDemo: stores.isDemo })
    .from(stores)
    .where(eq(stores.id, storeId))
    .limit(1)

  if (!store || store.isDemo !== 1) {
    throw new Error("NOT_DEMO_STORE")
  }

  await db.transaction(async (tx) => {
    await tx.delete(agentRuns).where(eq(agentRuns.storeId, storeId))
    await tx.delete(ledgerEntries).where(eq(ledgerEntries.storeId, storeId))
    await tx.delete(restockDrafts).where(eq(restockDrafts.storeId, storeId))
    await tx.delete(orders).where(eq(orders.storeId, storeId))
    await tx.delete(productionSlots).where(eq(productionSlots.storeId, storeId))
    await tx.delete(catalogItems).where(eq(catalogItems.storeId, storeId))
    await tx.delete(materials).where(eq(materials.storeId, storeId))
  })

  await seedStoreDefaults(db, storeId, { replaceExisting: true })
  return new Date().toISOString()
}

function loadLocalEnv(): void {
  const envPath = path.join(process.cwd(), ".env")
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    if (!line || line.trim().startsWith("#")) continue
    const idx = line.indexOf("=")
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let val = line.slice(idx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
  loadLocalEnv()
  ensureDemoStore(getDb())
    .then(() => {
      console.log("[seed] Demo store ready:", DEMO_STORE_SLUG)
      process.exit(0)
    })
    .catch((err: unknown) => {
      console.error("[seed] FAILED:", err instanceof Error ? err.message : "Unknown error")
      process.exit(1)
    })
}
