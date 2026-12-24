import crypto from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import { and, asc, eq } from "drizzle-orm"
import { Hono } from "hono"
import {
  CreateMaterialSchema,
  UpdateMaterialSchema,
  type MaterialCategory,
  type MaterialUnit,
} from "../../shared/schemas"
import { getDb } from "../db/client"
import { materials } from "../db/schema"
import { round2 } from "../domain/inventoryWaste"
import { getSession, requireSellerAuth } from "../middleware/auth"

function mapMaterialDto(row: typeof materials.$inferSelect) {
  return {
    id: row.id,
    storeId: row.storeId,
    name: row.name,
    category: row.category as MaterialCategory,
    color: row.color,
    unit: row.unit as MaterialUnit,
    stockQty: round2(row.stockQty),
    minStock: round2(row.minStock),
    unitCost: row.unitCost,
    updatedAt: row.updatedAt,
  }
}

export const materialsRouter = new Hono()

materialsRouter.use("*", requireSellerAuth)

materialsRouter.get("/", async (c) => {
  const session = getSession(c)
  const category = c.req.query("category")
  const db = getDb()

  const condition = category
    ? and(eq(materials.storeId, session.storeId), eq(materials.category, category))
    : eq(materials.storeId, session.storeId)

  const rows = await db
    .select()
    .from(materials)
    .where(condition)
    .orderBy(asc(materials.category), asc(materials.name))

  return c.json({ items: rows.map(mapMaterialDto) })
})

materialsRouter.post("/", zValidator("json", CreateMaterialSchema), async (c) => {
  const session = getSession(c)
  const input = c.req.valid("json")
  const db = getDb()
  const now = new Date().toISOString()
  const id = `mat_${crypto.randomBytes(6).toString("hex")}`

  const [created] = await db
    .insert(materials)
    .values({
      id,
      storeId: session.storeId,
      name: input.name,
      category: input.category,
      color: input.color,
      unit: input.unit,
      stockQty: round2(input.stockQty),
      minStock: round2(input.minStock),
      unitCost: input.unitCost,
      updatedAt: now,
    })
    .returning()

  return c.json({ item: mapMaterialDto(created) }, 201)
})

materialsRouter.patch("/:id", zValidator("json", UpdateMaterialSchema), async (c) => {
  const session = getSession(c)
  const id = c.req.param("id")
  const input = c.req.valid("json")
  const db = getDb()

  const [existing] = await db
    .select()
    .from(materials)
    .where(and(eq(materials.id, id), eq(materials.storeId, session.storeId)))
    .limit(1)

  if (!existing) {
    return c.json(
      { ok: false, error: { code: "MATERIAL_NOT_FOUND", message: "Bahan tidak ditemukan." } },
      404
    )
  }

  let nextStock = existing.stockQty
  if (input.stockQty !== undefined) {
    nextStock = round2(input.stockQty)
  } else if (input.stockDelta !== undefined) {
    nextStock = round2(existing.stockQty + input.stockDelta)
  }

  if (nextStock < 0) {
    return c.json(
      { ok: false, error: { code: "NEGATIVE_STOCK", message: "Stok tidak boleh kurang dari 0." } },
      400
    )
  }

  const [updated] = await db
    .update(materials)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.unit !== undefined ? { unit: input.unit } : {}),
      stockQty: nextStock,
      ...(input.minStock !== undefined ? { minStock: round2(input.minStock) } : {}),
      ...(input.unitCost !== undefined ? { unitCost: input.unitCost } : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(materials.id, id), eq(materials.storeId, session.storeId)))
    .returning()

  return c.json({ item: mapMaterialDto(updated) })
})
