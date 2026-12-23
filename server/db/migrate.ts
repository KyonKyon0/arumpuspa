import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { createClient } from "@libsql/client"

function loadDotEnv(envPath: string): void {
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/)
  for (const line of lines) {
    if (!line || line.trim().startsWith("#")) continue
    const idx = line.indexOf("=")
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let val = line.slice(idx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

function ensureLocalSecrets(envPath: string): void {
  if (!fs.existsSync(envPath)) return
  let raw = fs.readFileSync(envPath, "utf8")
  let changed = false
  if (raw.includes("ganti-dengan-random-string-minimal-32-karakter")) {
    raw = raw.replace(
      "ganti-dengan-random-string-minimal-32-karakter",
      crypto.randomBytes(32).toString("hex")
    )
    changed = true
  }
  if (raw.includes("ganti-dengan-secret-webhook-opsional")) {
    raw = raw.replace(
      "ganti-dengan-secret-webhook-opsional",
      crypto.randomBytes(24).toString("hex")
    )
    changed = true
  }
  if (changed) {
    fs.writeFileSync(envPath, raw, "utf8")
    console.log("[migrate] Generated random JWT_SECRET/WEBHOOK_SECRET in local .env")
  }
}

async function main(): Promise<void> {
  const root = process.cwd()
  const envPath = path.join(root, ".env")
  ensureLocalSecrets(envPath)
  loadDotEnv(envPath)

  const url = process.env.TURSO_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN
  if (!url) {
    throw new Error("TURSO_DATABASE_URL is not set")
  }

  const ddlPath = path.join(root, "server", "db", "schema.sql")
  const ddl = fs.readFileSync(ddlPath, "utf8")

  const client = createClient({ url, authToken })
  await client.executeMultiple(ddl)

  const tables = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  )
  const names = tables.rows.map((r) => String(r.name))
  console.log(`[migrate] OK — ${names.length} tables verified:`, names.join(", "))
  client.close()
}

main().catch((err: unknown) => {
  console.error("[migrate] FAILED:", err instanceof Error ? err.message : "Unknown error")
  process.exit(1)
})
