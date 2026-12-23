import type {
  BomRecipeItem,
  CatalogItemDTO,
  CatalogItemType,
  CraftType,
  MaterialCategory,
  MaterialDTO,
  MaterialUnit,
  RestockDraftDTO,
} from "../../api/types"

export type InventoryTabId = "materials" | "catalog" | "restock"

export interface MaterialFormValues {
  name: string
  category: MaterialCategory
  color: string
  unit: MaterialUnit
  stockQty: string
  minStock: string
  unitCost: string
}

export interface CatalogFormValues {
  name: string
  itemType: CatalogItemType
  craftType: CraftType
  sellingPrice: string
  stemsPerPack: string
  craftMinutes: string
  imageUrl: string
  bomRecipe: BomRecipeItem[]
  isActive: boolean
}

export interface MaterialsTableProps {
  materials: MaterialDTO[]
  isLoading: boolean
  pendingDeltaId: string | null
  onQuickAdjust: (material: MaterialDTO, delta: number) => void
  onEdit: (material: MaterialDTO) => void
}

export interface CatalogGridProps {
  items: CatalogItemDTO[]
  materialById: Record<string, MaterialDTO>
  isLoading: boolean
  onEdit: (item: CatalogItemDTO) => void
}

export interface RestockDraftsPanelProps {
  drafts: RestockDraftDTO[]
  isLoading: boolean
  processingId: string | null
  onApprove: (
    draftId: string,
    payload: {
      items: Array<{ materialId: string; qtyToBuy: number; unitCost: number }>
    }
  ) => Promise<void>
  onReject: (draftId: string) => Promise<void>
}
