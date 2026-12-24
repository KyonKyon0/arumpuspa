import { eq } from "drizzle-orm"
import type { AppDb } from "./client"
import { catalogItems, materials, productionSlots } from "./schema"

function formatDateIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/**
 * Seeds default synthetic materials, catalog BOM items, and 7 days of
 * production slots for a store. Idempotent when `replaceExisting` is false
 * (skips if materials already exist for this store).
 */
export async function seedStoreDefaults(
  db: AppDb,
  storeId: string,
  options: { replaceExisting?: boolean } = {}
): Promise<void> {
  if (!options.replaceExisting) {
    const existing = await db
      .select({ id: materials.id })
      .from(materials)
      .where(eq(materials.storeId, storeId))
      .limit(1)
    if (existing.length > 0) return
  }

  const pfx = storeId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "store"
  const now = new Date().toISOString()

  const matWrapPink = `${pfx}_mat_wrap_pink`
  const matWrapCream = `${pfx}_mat_wrap_cream`
  const matRibbonSage = `${pfx}_mat_ribbon_sage`
  const matPipePink = `${pfx}_mat_pipe_pink`
  const matPipeCream = `${pfx}_mat_pipe_cream`
  const matYarnPink = `${pfx}_mat_yarn_pink`
  const matFmnStem = `${pfx}_mat_fmn_stem`
  const matCard = `${pfx}_mat_card`

  await db
    .insert(materials)
    .values([
      {
        id: matWrapPink,
        storeId,
        name: "Kertas Cellophane Dusty Pink",
        category: "WRAPPING",
        color: "Dusty Pink",
        unit: "lembar",
        stockQty: 3.5,
        minStock: 2.0,
        unitCost: 2500,
        updatedAt: now,
      },
      {
        id: matWrapCream,
        storeId,
        name: "Kertas Cellophane Cream",
        category: "WRAPPING",
        color: "Cream",
        unit: "lembar",
        stockQty: 8.5,
        minStock: 3.0,
        unitCost: 2500,
        updatedAt: now,
      },
      {
        id: matRibbonSage,
        storeId,
        name: "Pita Satin Sage",
        category: "RIBBON",
        color: "Sage",
        unit: "meter",
        stockQty: 12.0,
        minStock: 3.0,
        unitCost: 1500,
        updatedAt: now,
      },
      {
        id: matPipePink,
        storeId,
        name: "Kawat Bulu Velvet Pink",
        category: "PIPEWIRE",
        color: "Pink",
        unit: "batang",
        stockQty: 40,
        minStock: 10,
        unitCost: 800,
        updatedAt: now,
      },
      {
        id: matPipeCream,
        storeId,
        name: "Kawat Bulu Cream",
        category: "PIPEWIRE",
        color: "Cream",
        unit: "batang",
        stockQty: 35,
        minStock: 10,
        unitCost: 800,
        updatedAt: now,
      },
      {
        id: matYarnPink,
        storeId,
        name: "Benang Milk Cotton Pink",
        category: "YARN",
        color: "Pink",
        unit: "gram",
        stockQty: 250,
        minStock: 80,
        unitCost: 175,
        updatedAt: now,
      },
      {
        id: matFmnStem,
        storeId,
        name: "Artificial Forget Me Not (Batang)",
        category: "ARTIFICIAL",
        color: "Soft Blue",
        unit: "batang",
        stockQty: 20,
        minStock: 8,
        unitCost: 2000,
        updatedAt: now,
      },
      {
        id: matCard,
        storeId,
        name: "Kartu Ucapan Linen",
        category: "ACCESSORY",
        color: "Ivory",
        unit: "pcs",
        stockQty: 25,
        minStock: 5,
        unitCost: 1000,
        updatedAt: now,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(catalogItems)
    .values([
      {
        id: `${pfx}_cat_pkg_crochet50`,
        storeId,
        name: "Paket Mini Full Crochet 50k",
        itemType: "PACKAGE",
        craftType: "CROCHET",
        sellingPrice: 50_000,
        stemsPerPack: 3,
        craftMinutes: 45,
        bomRecipeJson: [
          { material_id: matYarnPink, qty_needed: 120 },
          { material_id: matWrapCream, qty_needed: 1.5 },
          { material_id: matRibbonSage, qty_needed: 0.8 },
          { material_id: matCard, qty_needed: 1 },
        ],
        imageUrl: "/catalog/single-bouquet-daisy-pink.jpg",
        isActive: 1,
      },
      {
        id: `${pfx}_cat_lily_pink`,
        storeId,
        name: "Lily Pipewire Pink",
        itemType: "CENTERPIECE",
        craftType: "PIPEWIRE",
        sellingPrice: 22_000,
        stemsPerPack: 1,
        craftMinutes: 20,
        bomRecipeJson: [{ material_id: matPipePink, qty_needed: 6 }],
        imageUrl: "/catalog/single-lily-pink.jpg",
        isActive: 1,
      },
      {
        id: `${pfx}_cat_daisy_crochet`,
        storeId,
        name: "Daisy Crochet Cream",
        itemType: "CENTERPIECE",
        craftType: "CROCHET",
        sellingPrice: 20_000,
        stemsPerPack: 1,
        craftMinutes: 25,
        bomRecipeJson: [{ material_id: matYarnPink, qty_needed: 40 }],
        imageUrl: "/catalog/single-bouquet-lily-pink.jpg",
        isActive: 1,
      },
      {
        id: `${pfx}_cat_fmn_pack`,
        storeId,
        name: "Forget Me Not Pack",
        itemType: "FILLER",
        craftType: "ARTIFICIAL",
        sellingPrice: 12_000,
        stemsPerPack: 4,
        craftMinutes: 5,
        bomRecipeJson: [{ material_id: matFmnStem, qty_needed: 4 }],
        imageUrl: "/catalog/stems/forget-me-not.jpg",
        isActive: 1,
      },
    ])
    .onConflictDoNothing()

  const baseDate = new Date()
  const slotRows = Array.from({ length: 7 }, (_, offset) => {
    const d = new Date(baseDate)
    d.setUTCDate(baseDate.getUTCDate() + offset)
    const slotDate = formatDateIso(d)
    return {
      id: `${pfx}_slot_${slotDate.replace(/-/g, "")}`,
      storeId,
      slotDate,
      maxBouquets: 5,
      bookedBouquets: 0,
      maxCraftMinutes: 240,
      bookedMinutes: 0,
      notes: null,
    }
  })

  await db.insert(productionSlots).values(slotRows).onConflictDoNothing()
}
