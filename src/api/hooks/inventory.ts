import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { apiClient } from "../client"
import type {
  BomRecipeItem,
  CatalogItemDTO,
  CatalogItemType,
  CraftType,
  MaterialCategory,
  MaterialDTO,
  MaterialUnit,
} from "../types"

export interface CreateMaterialPayload {
  name: string
  category: MaterialCategory
  color: string
  unit: MaterialUnit
  stockQty: number
  minStock: number
  unitCost: number
}

export interface PatchMaterialPayload {
  name?: string
  category?: MaterialCategory
  color?: string
  unit?: MaterialUnit
  stockQty?: number
  stockDelta?: number
  minStock?: number
  unitCost?: number
}

export interface CreateCatalogPayload {
  name: string
  itemType: CatalogItemType
  craftType: CraftType
  sellingPrice: number
  stemsPerPack: number
  craftMinutes: number
  imageUrl?: string | null
  bomRecipe: BomRecipeItem[]
  isActive?: boolean
}

export type PatchCatalogPayload = Partial<CreateCatalogPayload>

export function useMaterials() {
  return useQuery<{ items: MaterialDTO[] }>({
    queryKey: ["materials"],
    queryFn: () => apiClient.get<{ items: MaterialDTO[] }>("/materials"),
    staleTime: 15_000,
  })
}

export function useCreateMaterial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateMaterialPayload) =>
      apiClient.post<{ item: MaterialDTO }>("/materials", payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["materials"] })
    },
  })
}

export function useUpdateMaterial() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PatchMaterialPayload }) =>
      apiClient.patch<{ item: MaterialDTO }>(`/materials/${id}`, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["materials"] })
    },
  })
}

export function useCatalog() {
  return useQuery<{ items: CatalogItemDTO[] }>({
    queryKey: ["catalog"],
    queryFn: () => apiClient.get<{ items: CatalogItemDTO[] }>("/catalog"),
    staleTime: 20_000,
  })
}

export function useCreateCatalogItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCatalogPayload) =>
      apiClient.post<{ item: CatalogItemDTO }>("/catalog", payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalog"] })
    },
  })
}

export function useUpdateCatalogItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PatchCatalogPayload }) =>
      apiClient.patch<{ item: CatalogItemDTO }>(`/catalog/${id}`, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["catalog"] })
    },
  })
}
