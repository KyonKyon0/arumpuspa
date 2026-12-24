import fs from "node:fs"
import path from "node:path"

/**
 * Loads missing keys from a local `.env` file into `process.env`.
 * Does not overwrite variables already provided by the host environment.
 */
export function loadDotEnv(envPath = path.join(process.cwd(), ".env")): void {
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    if (!line || line.trim().startsWith("#")) continue
    const idx = line.indexOf("=")
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let value = line.slice(idx + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}
