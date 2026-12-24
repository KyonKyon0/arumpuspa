import crypto from "node:crypto"
import { zValidator } from "@hono/zod-validator"
import { and, asc, eq, inArray } from "drizzle-orm"
import { Hono } from "hono"
import {
  CreateCatalogItemSchema,
  UpdateCatalogItemSchema,
  type BomRecipeItem,
  type CatalogItemType,
  type CraftType,
} from "../../shared/schemas"
import { getDb, type AppDb } from "../db/client"
import { catalogItems, materials, type BomRecipeRow } from "../db/schema"
import { round2 } from "../domain/inventoryWaste"
import { getSession, requireSellerAuth } from "../middleware/auth"

function mapCatalogDto(row: typeof catalogItems.$inferSelect) {
  return {
    id: row.id,
    storeId: row.storeId,
    name: row.name,
    itemType: row.itemType as CatalogItemType,
    craftType: row.craftType as CraftType,
    sellingPrice: row.sellingPrice,
    stemsPerPack: row.stemsPerPack,
    craftMinutes: row.craftMinutes,
    bomRecipe: (row.bomRecipeJson ?? []).map((b) => ({
      materialId: b.material_id,
      qtyNeeded: b.qty_needed,
    })),
    imageUrl: row.imageUrl ?? null,
    isActive: row.isActive === 1,
  }
}

async function validateBomOwnership(
  db: AppDb,
  storeId: string,
  bom: BomRecipeItem[]
): Promise<boolean> {
  if (bom.length === 0) return true
  const ids = Array.from(new Set(bom.map((b) => b.materialId)))
  const found = await db
    .select({ id: materials.id })
    .from(materials)
    .where(and(eq(materials.storeId, storeId), inArray(materials.id, ids)))
  return found.length === ids.length
}

function toBomRows(bom: BomRecipeItem[]): BomRecipeRow[] {
  return bom.map((b) => ({
    material_id: b.materialId,
    qty_needed: round2(b.qtyNeeded),
  }))
}

export const catalogRouter = new Hono()

catalogRouter.use("*", requireSellerAuth)

catalogRouter.get("/", async (c) => {
  const session = getSession(c)
  const itemType = c.req.query("type")
  const activeParam = c.req.query("active")
  const db = getDb()

  const conditions = [eq(catalogItems.storeId, session.storeId)]
  if (itemType) conditions.push(eq(catalogItems.itemType, itemType))
  if (activeParam === "true" || activeParam === "1") {
    conditions.push(eq(catalogItems.isActive, 1))
  } else if (activeParam === "false" || activeParam === "0") {
    conditions.push(eq(catalogItems.isActive, 0))
  }

  const rows = await db
    .select()
    .from(catalogItems)
    .where(and(...conditions))
    .orderBy(asc(catalogItems.itemType), asc(catalogItems.name))

  return c.json({ items: rows.map(mapCatalogDto) })
})

catalogRouter.post("/", zValidator("json", CreateCatalogItemSchema), async (c) => {
  const session = getSession(c)
  const input = c.req.valid("json")
  const db = getDb()

  const bomOk = await validateBomOwnership(db, session.storeId, input.bomRecipe)
  if (!bomOk) {
    return c.json(
      { ok: false, error: { code: "INVALID_BOM", message: "Ada materialId BOM yang tidak valid untuk toko ini." } },
      400
    )
  }

  const id = `cat_${crypto.randomBytes(6).toString("hex")}`
  const [created] = await db
    .insert(catalogItems)
    .values({
      id,
      storeId: session.storeId,
      name: input.name,
      itemType: input.itemType,
      craftType: input.craftType,
      sellingPrice: input.sellingPrice,
      stemsPerPack: input.stemsPerPack,
      craftMinutes: input.craftMinutes,
      bomRecipeJson: toBomRows(input.bomRecipe),
      imageUrl: input.imageUrl ?? null,
      isActive: input.isActive === false ? 0 : 1,
    })
    .returning()

  return c.json({ item: mapCatalogDto(created) }, 201)
})

catalogRouter.patch("/:id", zValidator("json", UpdateCatalogItemSchema), async (c) => {
  const session = getSession(c)
  const id = c.req.param("id")
  const input = c.req.valid("json")
  const db = getDb()

  const [existing] = await db
    .select({ id: catalogItems.id })
    .from(catalogItems)
    .where(and(eq(catalogItems.id, id), eq(catalogItems.storeId, session.storeId)))
    .limit(1)

  if (!existing) {
    return c.json(
      { ok: false, error: { code: "CATALOG_NOT_FOUND", message: "Item katalog tidak ditemukan." } },
      404
    )
  }

  if (input.bomRecipe !== undefined) {
    const bomOk = await validateBomOwnership(db, session.storeId, input.bomRecipe)
    if (!bomOk) {
      return c.json(
        { ok: false, error: { code: "INVALID_BOM", message: "Ada materialId BOM yang tidak valid untuk toko ini." } },
        400
      )
    }
  }

  const [updated] = await db
    .update(catalogItems)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.itemType !== undefined ? { itemType: input.itemType } : {}),
      ...(input.craftType !== undefined ? { craftType: input.craftType } : {}),
      ...(input.sellingPrice !== undefined ? { sellingPrice: input.sellingPrice } : {}),
      ...(input.stemsPerPack !== undefined ? { stemsPerPack: input.stemsPerPack } : {}),
      ...(input.craftMinutes !== undefined ? { craftMinutes: input.craftMinutes } : {}),
      ...(input.bomRecipe !== undefined ? { bomRecipeJson: toBomRows(input.bomRecipe) } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive ? 1 : 0 } : {}),
    })
    .where(and(eq(catalogItems.id, id), eq(catalogItems.storeId, session.storeId)))
    .returning()

  return c.json({ item: mapCatalogDto(updated) })
})
