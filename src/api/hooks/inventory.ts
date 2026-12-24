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
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: ["materials"] })
      const previous = queryClient.getQueryData<{ items: MaterialDTO[] }>(["materials"])
      if (previous) {
        queryClient.setQueryData<{ items: MaterialDTO[] }>(["materials"], {
          items: previous.items.map((mat) =>
            mat.id === id
              ? {
                  ...mat,
                  ...(payload.name !== undefined ? { name: payload.name } : {}),
                  ...(payload.category !== undefined ? { category: payload.category } : {}),
                  ...(payload.color !== undefined ? { color: payload.color } : {}),
                  ...(payload.unit !== undefined ? { unit: payload.unit } : {}),
                  ...(payload.stockQty !== undefined ? { stockQty: payload.stockQty } : {}),
                  ...(payload.minStock !== undefined ? { minStock: payload.minStock } : {}),
                  ...(payload.unitCost !== undefined ? { unitCost: payload.unitCost } : {}),
                }
              : mat
          ),
        })
      }
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["materials"], context.previous)
      }
    },
    onSettled: () => {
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
