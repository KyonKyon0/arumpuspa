import type { BomRecipeRow } from "./schema"

export interface SeedMaterialIds {
  matWrapPink: string
  matWrapCream: string
  matRibbonSage: string
  matPipePink: string
  matPipeCream: string
  matYarnPink: string
  matFmnStem: string
  matCard: string
}

export interface SeedCatalogRow {
  id: string
  storeId: string
  name: string
  itemType: "PACKAGE" | "CENTERPIECE" | "FILLER"
  craftType: "CROCHET" | "PIPEWIRE" | "ARTIFICIAL" | "MIXED"
  sellingPrice: number
  stemsPerPack: number
  craftMinutes: number
  bomRecipeJson: BomRecipeRow[]
  imageUrl: string
  isActive: number
}

/**
 * Default 22-item catalog matching `src/api/mocks/catalog.ts` prices and
 * cloud photos hosted on ImageKit (`/arumpuspa-media/catalog/`).
 */
export function buildDefaultCatalogItems(
  storeId: string,
  pfx: string,
  mats: SeedMaterialIds
): SeedCatalogRow[] {
  const {
    matWrapPink,
    matWrapCream,
    matRibbonSage,
    matPipePink,
    matPipeCream,
    matYarnPink,
    matFmnStem,
    matCard,
  } = mats

  return [
    // Single Flowers (17k)
    {
      id: `${pfx}_cat_single_lily_purple`,
      storeId,
      name: "Single Lily Ungu",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 17_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 5 },
        { material_id: matWrapCream, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-lily-purple.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_single_lily_pink`,
      storeId,
      name: "Single Lily Pink",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 17_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 5 },
        { material_id: matWrapPink, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-lily-pink.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_single_lily_blue`,
      storeId,
      name: "Single Lily Biru",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 17_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [
        { material_id: matPipeCream, qty_needed: 5 },
        { material_id: matWrapCream, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-lily-blue.jpg",
      isActive: 1,
    },
    // Single Bouquet (25k)
    {
      id: `${pfx}_cat_single_bq_daisy_pink`,
      storeId,
      name: "Single Bouquet Daisy Pink",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 25_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 6 },
        { material_id: matWrapPink, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-bouquet-daisy-pink.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_single_bq_lily_pink`,
      storeId,
      name: "Single Bouquet Lily Pink",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 25_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 6 },
        { material_id: matWrapPink, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-bouquet-lily-pink.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_single_bq_garbera_blue`,
      storeId,
      name: "Single Bouquet Garbera Biru",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 25_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [
        { material_id: matPipeCream, qty_needed: 6 },
        { material_id: matWrapCream, qty_needed: 1.5 },
        { material_id: matRibbonSage, qty_needed: 0.8 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/single-bouquet-garbera-blue.jpg",
      isActive: 1,
    },
    // Medium Bouquet (55k & 65k)
    {
      id: `${pfx}_cat_med_bq_cosmos`,
      storeId,
      name: "Medium Cosmos & Garbera",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 55_000,
      stemsPerPack: 1,
      craftMinutes: 45,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 10 },
        { material_id: matWrapCream, qty_needed: 2.5 },
        { material_id: matRibbonSage, qty_needed: 1.2 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/medium-bouquet-cosmos-garbera.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_med_bq_lily_pink`,
      storeId,
      name: "Medium Lily & Garbera Pink",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 55_000,
      stemsPerPack: 1,
      craftMinutes: 45,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 10 },
        { material_id: matWrapPink, qty_needed: 2.5 },
        { material_id: matRibbonSage, qty_needed: 1.2 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/medium-bouquet-lily-garbera-pink.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_med_bq_lily_white`,
      storeId,
      name: "Medium Lily & Garbera White",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 55_000,
      stemsPerPack: 1,
      craftMinutes: 45,
      bomRecipeJson: [
        { material_id: matPipeCream, qty_needed: 10 },
        { material_id: matWrapCream, qty_needed: 2.5 },
        { material_id: matRibbonSage, qty_needed: 1.2 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/medium-bouquet-lily-garbera-white.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_med_bq_twin_lily`,
      storeId,
      name: "Medium Twin Lily",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 65_000,
      stemsPerPack: 1,
      craftMinutes: 55,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 12 },
        { material_id: matWrapCream, qty_needed: 2.5 },
        { material_id: matRibbonSage, qty_needed: 1.2 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/medium-bouquet-twin-lily.jpg",
      isActive: 1,
    },
    // Large Bouquet (130k)
    {
      id: `${pfx}_cat_large_bq_pink_lilac`,
      storeId,
      name: "Large Pink Lilac",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 130_000,
      stemsPerPack: 1,
      craftMinutes: 95,
      bomRecipeJson: [
        { material_id: matPipePink, qty_needed: 18 },
        { material_id: matWrapPink, qty_needed: 3.5 },
        { material_id: matRibbonSage, qty_needed: 1.8 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/large-bouquet-pink-lilac.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_large_bq_peach_orange`,
      storeId,
      name: "Large Peach Orange",
      itemType: "PACKAGE",
      craftType: "PIPEWIRE",
      sellingPrice: 130_000,
      stemsPerPack: 1,
      craftMinutes: 95,
      bomRecipeJson: [
        { material_id: matPipeCream, qty_needed: 18 },
        { material_id: matWrapCream, qty_needed: 3.5 },
        { material_id: matRibbonSage, qty_needed: 1.8 },
        { material_id: matCard, qty_needed: 1 },
      ],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/large-bouquet-peach-orange.jpg",
      isActive: 1,
    },
    // Custom Bouquet — Bunga Utama (Centerpiece)
    {
      id: `${pfx}_cat_garbera`,
      storeId,
      name: "Garbera",
      itemType: "CENTERPIECE",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 20,
      bomRecipeJson: [{ material_id: matPipeCream, qty_needed: 5 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/garbera.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_rose`,
      storeId,
      name: "Rose",
      itemType: "CENTERPIECE",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [{ material_id: matYarnPink, qty_needed: 20 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/rose.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_daffodil`,
      storeId,
      name: "Daffodil",
      itemType: "CENTERPIECE",
      craftType: "PIPEWIRE",
      sellingPrice: 12_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [{ material_id: matPipeCream, qty_needed: 6 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/daffodil.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_lily`,
      storeId,
      name: "Lily",
      itemType: "CENTERPIECE",
      craftType: "PIPEWIRE",
      sellingPrice: 11_000,
      stemsPerPack: 1,
      craftMinutes: 25,
      bomRecipeJson: [{ material_id: matPipePink, qty_needed: 6 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/lily.jpg",
      isActive: 1,
    },
    // Custom Bouquet — Filler Flowers
    {
      id: `${pfx}_cat_fmn`,
      storeId,
      name: "Forget Me Not",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 9_000,
      stemsPerPack: 4,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matFmnStem, qty_needed: 4 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/forget-me-not.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_lily_valley`,
      storeId,
      name: "Lily of the Valley",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matPipeCream, qty_needed: 4 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/lily-of-the-valley.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_mini_lily`,
      storeId,
      name: "Mini Lily",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matPipePink, qty_needed: 4 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/mini-lily.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_mini_daffodil`,
      storeId,
      name: "Mini Daffodil",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 2,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matPipeCream, qty_needed: 3 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/mini-daffodil.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_cala_lily`,
      storeId,
      name: "Cala Lily",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matPipeCream, qty_needed: 4 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/cala-lily.jpg",
      isActive: 1,
    },
    {
      id: `${pfx}_cat_poppy`,
      storeId,
      name: "Poppy",
      itemType: "FILLER",
      craftType: "PIPEWIRE",
      sellingPrice: 8_000,
      stemsPerPack: 1,
      craftMinutes: 15,
      bomRecipeJson: [{ material_id: matPipePink, qty_needed: 4 }],
      imageUrl: "https://ik.imagekit.io/devilsdudde/arumpuspa-media/catalog/stems/poppy.jpg",
      isActive: 1,
    },
  ]
}
