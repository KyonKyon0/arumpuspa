import { Badge, Box, Button, Flex, Stack, Text } from "@chakra-ui/react"
import { Plus } from "lucide-react"
import { motion } from "motion/react"
import { useMemo, useState } from "react"
import {
  useCatalog,
  useCreateCatalogItem,
  useCreateMaterial,
  useMaterials,
  useUpdateCatalogItem,
  useUpdateMaterial,
} from "../../api/hooks/inventory"
import {
  useApproveRestockDraft,
  useRejectRestockDraft,
  useRestockDrafts,
} from "../../api/hooks/restock"
import type { CatalogItemDTO, MaterialDTO } from "../../api/types"
import { CatalogFormDialog } from "../../components/inventory/CatalogFormDialog"
import { CatalogGrid } from "../../components/inventory/CatalogGrid"
import { MaterialFormDialog } from "../../components/inventory/MaterialFormDialog"
import { MaterialsTable } from "../../components/inventory/MaterialsTable"
import { RestockDraftsPanel } from "../../components/inventory/RestockDraftsPanel"
import type {
  CatalogFormValues,
  InventoryTabId,
  MaterialFormValues,
} from "../../components/inventory/types"
import { ErrorBannerSoft } from "../../components/ui/ErrorBannerSoft"
import { PageHeader } from "../../components/ui/PageHeader"
import { toaster } from "../../components/ui/Toaster"
import { round2 } from "../../utils/format"

const MotionBox = motion.create(Box)

export function InventoryPage() {
  const [activeTab, setActiveTab] = useState<InventoryTabId>("materials")
  const [materialDialogOpen, setMaterialDialogOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<MaterialDTO | null>(null)
  const [catalogDialogOpen, setCatalogDialogOpen] = useState(false)
  const [editingCatalog, setEditingCatalog] = useState<CatalogItemDTO | null>(null)
  const [pendingDeltaId, setPendingDeltaId] = useState<string | null>(null)
  const [processingRestockId, setProcessingRestockId] = useState<string | null>(null)

  const materialsQuery = useMaterials()
  const catalogQuery = useCatalog()
  const restockQuery = useRestockDrafts()

  const createMaterial = useCreateMaterial()
  const updateMaterial = useUpdateMaterial()
  const createCatalog = useCreateCatalogItem()
  const updateCatalog = useUpdateCatalogItem()
  const approveRestock = useApproveRestockDraft()
  const rejectRestock = useRejectRestockDraft()

  const materials = materialsQuery.data?.items ?? []
  const catalogItems = catalogQuery.data?.items ?? []
  const restockDrafts = restockQuery.data?.drafts ?? []

  const materialById = useMemo<Record<string, MaterialDTO>>(() => {
    const map: Record<string, MaterialDTO> = {}
    for (const m of materials) map[m.id] = m
    return map
  }, [materials])

  const pendingRestockCount = useMemo(
    () => restockDrafts.filter((d) => d.status === "PENDING_APPROVAL").length,
    [restockDrafts]
  )
  const lowStockCount = useMemo(
    () => materials.filter((m) => m.stockQty <= m.minStock).length,
    [materials]
  )

  const handleQuickAdjust = async (material: MaterialDTO, delta: number) => {
    setPendingDeltaId(material.id)
    try {
      const nextStock = Math.max(0, round2(material.stockQty + delta))
      await updateMaterial.mutateAsync({
        id: material.id,
        payload: { stockQty: nextStock, stockDelta: delta },
      })
    } catch (err) {
      toaster.create({
        title: "Gagal memperbarui stok",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    } finally {
      setPendingDeltaId(null)
    }
  }

  const handleSaveMaterial = async (values: MaterialFormValues) => {
    const payload = {
      name: values.name.trim(),
      category: values.category,
      color: values.color.trim() || "netral",
      unit: values.unit,
      stockQty: round2(Number(values.stockQty)),
      minStock: round2(Number(values.minStock)),
      unitCost: Math.round(Number(values.unitCost)),
    }
    try {
      if (editingMaterial) {
        await updateMaterial.mutateAsync({ id: editingMaterial.id, payload })
        toaster.create({ title: "Bahan baku diperbarui", type: "success" })
      } else {
        await createMaterial.mutateAsync(payload)
        toaster.create({ title: "Bahan baku ditambahkan", type: "success" })
      }
      setMaterialDialogOpen(false)
      setEditingMaterial(null)
    } catch (err) {
      toaster.create({
        title: "Gagal menyimpan bahan baku",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    }
  }

  const handleSaveCatalog = async (values: CatalogFormValues) => {
    const payload = {
      name: values.name.trim(),
      itemType: values.itemType,
      craftType: values.craftType,
      sellingPrice: Math.round(Number(values.sellingPrice)),
      stemsPerPack: Math.max(1, Math.round(Number(values.stemsPerPack))),
      craftMinutes: Math.max(1, Math.round(Number(values.craftMinutes))),
      imageUrl: values.imageUrl.trim() || null,
      bomRecipe: values.bomRecipe,
      isActive: values.isActive,
    }
    try {
      if (editingCatalog) {
        await updateCatalog.mutateAsync({ id: editingCatalog.id, payload })
        toaster.create({ title: "Item katalog diperbarui", type: "success" })
      } else {
        await createCatalog.mutateAsync(payload)
        toaster.create({ title: "Item katalog ditambahkan", type: "success" })
      }
      setCatalogDialogOpen(false)
      setEditingCatalog(null)
    } catch (err) {
      toaster.create({
        title: "Gagal menyimpan item katalog",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    }
  }

  const handleApproveRestock = async (
    draftId: string,
    payload: {
      items: Array<{ materialId: string; qtyToBuy: number; unitCost: number }>
    }
  ) => {
    setProcessingRestockId(draftId)
    try {
      await approveRestock.mutateAsync({ id: draftId, payload })
      toaster.create({
        title: "Restock disetujui",
        description: "Stok bahan bertambah & tercatat ke Pembukuan.",
        type: "success",
      })
    } catch (err) {
      toaster.create({
        title: "Gagal menyetujui restock",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    } finally {
      setProcessingRestockId(null)
    }
  }

  const handleRejectRestock = async (draftId: string) => {
    setProcessingRestockId(draftId)
    try {
      await rejectRestock.mutateAsync(draftId)
      toaster.create({
        title: "Draf restock ditolak",
        description: "Stok & pembukuan tidak berubah.",
        type: "info",
      })
    } catch (err) {
      toaster.create({
        title: "Gagal menolak draf restock",
        description: err instanceof Error ? err.message : "Coba lagi sebentar.",
        type: "error",
      })
    } finally {
      setProcessingRestockId(null)
    }
  }

  const tabs: Array<{ id: InventoryTabId; label: string; count?: number; warn?: boolean }> = [
    { id: "materials", label: "Stok Bahan", count: lowStockCount, warn: lowStockCount > 0 },
    { id: "catalog", label: "Katalog Buket" },
    {
      id: "restock",
      label: "Draf Restock AI",
      count: pendingRestockCount,
      warn: pendingRestockCount > 0,
    },
  ]

  const hasError =
    (activeTab === "materials" && materialsQuery.isError) ||
    (activeTab === "catalog" && catalogQuery.isError) ||
    (activeTab === "restock" && restockQuery.isError)

  return (
    <MotionBox
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
      w="full"
    >
      <Stack gap={5}>
        <PageHeader
          title="Stok & Katalog"
          description="Bahan baku pecahan (0,5 lembar), resep BOM, dan persetujuan draf restock AI."
          mobileOnlyTitle
          action={
            activeTab === "materials" ? (
              <Button
                type="button"
                minH="44px"
                px={4}
                rounded="full"
                variant="plain"
                className="btn-botanical-cta"
                onClick={() => {
                  setEditingMaterial(null)
                  setMaterialDialogOpen(true)
                }}
              >
                <Flex align="center" gap={1.5}>
                  <Plus size={16} strokeWidth={2} aria-hidden="true" />
                  <Text as="span" fontSize="13px" fontWeight="700">
                    Tambah Bahan
                  </Text>
                </Flex>
              </Button>
            ) : activeTab === "catalog" ? (
              <Button
                type="button"
                minH="44px"
                px={4}
                rounded="full"
                variant="plain"
                className="btn-botanical-cta"
                onClick={() => {
                  setEditingCatalog(null)
                  setCatalogDialogOpen(true)
                }}
              >
                <Flex align="center" gap={1.5}>
                  <Plus size={16} strokeWidth={2} aria-hidden="true" />
                  <Text as="span" fontSize="13px" fontWeight="700">
                    Tambah Katalog
                  </Text>
                </Flex>
              </Button>
            ) : null
          }
        />

        {/* Segmented tabs (single-row horizontal swipe rail on mobile) */}
        <Flex
          role="tablist"
          aria-label="Tab inventaris"
          p={1}
          borderRadius="13px"
          className="dash-well scroll-rail"
          gap={1}
          flexWrap="nowrap"
          maxW="full"
          w={{ base: "full", sm: "fit-content" }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <Button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                size="sm"
                minH="38px"
                px={4}
                flexShrink={0}
                rounded="10px"
                variant="plain"
                bg={active ? "bg.surface" : "transparent"}
                color={active ? "fg.default" : "fg.muted"}
                boxShadow={active ? "soft" : "none"}
                fontSize="13px"
                fontWeight={active ? "700" : "600"}
                whiteSpace="nowrap"
                onClick={() => setActiveTab(tab.id)}
              >
                <Flex align="center" gap={2}>
                  <Text as="span">{tab.label}</Text>
                  {tab.count !== undefined && tab.count > 0 && (
                    <Badge
                      rounded="full"
                      px={1.5}
                      py={0.5}
                      bg={tab.warn ? "status.warn.bg" : "bg.subtle"}
                      color={tab.warn ? "status.warn.fg" : "fg.muted"}
                      fontSize="11px"
                      className="tabular-nums"
                    >
                      {tab.count}
                    </Badge>
                  )}
                </Flex>
              </Button>
            )
          })}
        </Flex>

        {hasError && (
          <ErrorBannerSoft
            title="Gagal memuat data inventaris"
            message="Periksa koneksi lalu coba muat ulang."
            onRetry={() => {
              if (activeTab === "materials") void materialsQuery.refetch()
              if (activeTab === "catalog") void catalogQuery.refetch()
              if (activeTab === "restock") void restockQuery.refetch()
            }}
          />
        )}

        {activeTab === "materials" && (
          <MaterialsTable
            materials={materials}
            isLoading={materialsQuery.isLoading}
            pendingDeltaId={pendingDeltaId}
            onQuickAdjust={handleQuickAdjust}
            onEdit={(mat) => {
              setEditingMaterial(mat)
              setMaterialDialogOpen(true)
            }}
          />
        )}

        {activeTab === "catalog" && (
          <CatalogGrid
            items={catalogItems}
            materialById={materialById}
            isLoading={catalogQuery.isLoading}
            onEdit={(item) => {
              setEditingCatalog(item)
              setCatalogDialogOpen(true)
            }}
          />
        )}

        {activeTab === "restock" && (
          <RestockDraftsPanel
            drafts={restockDrafts}
            isLoading={restockQuery.isLoading}
            processingId={processingRestockId}
            onApprove={handleApproveRestock}
            onReject={handleRejectRestock}
          />
        )}
      </Stack>

      <MaterialFormDialog
        open={materialDialogOpen}
        editing={editingMaterial}
        isSaving={createMaterial.isPending || updateMaterial.isPending}
        onClose={() => {
          setMaterialDialogOpen(false)
          setEditingMaterial(null)
        }}
        onSubmit={handleSaveMaterial}
      />

      <CatalogFormDialog
        open={catalogDialogOpen}
        editing={editingCatalog}
        materials={materials}
        isSaving={createCatalog.isPending || updateCatalog.isPending}
        onClose={() => {
          setCatalogDialogOpen(false)
          setEditingCatalog(null)
        }}
        onSubmit={handleSaveCatalog}
      />
    </MotionBox>
  )
}
