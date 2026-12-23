import {
  Box,
  Button,
  Flex,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { Package, Pencil } from "lucide-react"
import type { MaterialCategory, MaterialDTO } from "../../api/types"
import { formatQuantity, formatRupiah } from "../../utils/format"
import { EmptyStateCard } from "../ui/EmptyStateCard"
import { StatusBadge } from "../ui/StatusBadge"
import { QuickStockOpnameControl } from "./QuickStockOpnameControl"
import type { MaterialsTableProps } from "./types"

const CATEGORY_LABEL: Record<MaterialCategory, string> = {
  WRAPPING: "Wrapping",
  RIBBON: "Pita",
  PIPEWIRE: "Kawat Bulu",
  YARN: "Benang",
  ARTIFICIAL: "Artifisial",
  ACCESSORY: "Aksesoris",
}

function getStockBadgeVariant(material: MaterialDTO) {
  if (material.stockQty <= 0) return "OUT_OF_STOCK" as const
  if (material.stockQty <= material.minStock) return "LOW_STOCK" as const
  return "SAFE" as const
}

export function MaterialsTable({
  materials,
  isLoading,
  pendingDeltaId,
  onQuickAdjust,
  onEdit,
}: MaterialsTableProps) {
  if (isLoading) {
    return (
      <Stack gap={3}>
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height="64px" borderRadius="18px" />
        ))}
      </Stack>
    )
  }

  if (materials.length === 0) {
    return (
      <EmptyStateCard
        icon={Package}
        title="Belum ada bahan baku"
        description="Tambahkan kertas wrapping, pita, kawat bulu, atau benang agar agen AI dapat menghitung stok & HPP dengan akurat."
      />
    )
  }

  return (
    <>
      {/* Desktop table */}
      <Box
        display={{ base: "none", md: "block" }}
        className="glass-dash-pane"
        borderRadius="22px"
        overflow="hidden"
      >
        <Table.ScrollArea>
          <Table.Root size="md" interactive>
            <Table.Header bg="bg.subtle">
              <Table.Row>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted">
                  Bahan &amp; Warna
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted">
                  Kategori
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted">
                  Status
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted" textAlign="right">
                  Batas Min
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted" textAlign="right">
                  Modal / Unit
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted" textAlign="center">
                  Opname Cepat
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3.5} px={4} fontSize="12px" color="fg.muted" textAlign="right">
                  Aksi
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {materials.map((material) => {
                const badgeVariant = getStockBadgeVariant(material)
                const isLow = badgeVariant !== "SAFE"
                return (
                  <Table.Row
                    key={material.id}
                    bg={
                      badgeVariant === "OUT_OF_STOCK"
                        ? "status.danger.bg"
                        : isLow
                          ? "status.warn.bg"
                          : "transparent"
                    }
                  >
                    <Table.Cell py={3} px={4}>
                      <Stack gap={0}>
                        <Text fontSize="13px" fontWeight="700" color="fg.default">
                          {material.name}
                        </Text>
                        <Text fontSize="12px" color="fg.muted">
                          Warna: {material.color}
                        </Text>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <Text fontSize="13px" color="fg.default">
                        {CATEGORY_LABEL[material.category]}
                      </Text>
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <StatusBadge variant={badgeVariant} size="sm" />
                    </Table.Cell>
                    <Table.Cell py={3} px={4} textAlign="right">
                      <Text fontSize="13px" color="fg.muted" className="tabular-nums">
                        {formatQuantity(material.minStock, material.unit)}
                      </Text>
                    </Table.Cell>
                    <Table.Cell py={3} px={4} textAlign="right">
                      <Text fontSize="13px" fontWeight="600" color="fg.default" className="tabular-nums">
                        {formatRupiah(material.unitCost)}
                      </Text>
                    </Table.Cell>
                    <Table.Cell py={3} px={4}>
                      <Flex justify="center">
                        <QuickStockOpnameControl
                          material={material}
                          disabled={pendingDeltaId === material.id}
                          onAdjust={(delta) => onQuickAdjust(material, delta)}
                        />
                      </Flex>
                    </Table.Cell>
                    <Table.Cell py={3} px={4} textAlign="right">
                      <Button
                        type="button"
                        size="sm"
                        minH="40px"
                        px={3}
                        rounded="12px"
                        variant="plain"
                        className="glass-dash-chip"
                        color="fg.default"
                        onClick={() => onEdit(material)}
                        aria-label={`Edit ${material.name}`}
                      >
                        <Flex align="center" gap={1.5}>
                          <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                          <Text as="span" fontSize="12px" fontWeight="600">
                            Edit
                          </Text>
                        </Flex>
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      </Box>

      {/* Mobile cards */}
      <Stack display={{ base: "flex", md: "none" }} gap={3}>
        {materials.map((material) => {
          const badgeVariant = getStockBadgeVariant(material)
          const isLow = badgeVariant !== "SAFE"
          return (
            <Box
              key={material.id}
              p={4}
              borderRadius="18px"
              bg={
                badgeVariant === "OUT_OF_STOCK"
                  ? "status.danger.bg"
                  : isLow
                    ? "status.warn.bg"
                    : "bg.surface"
              }
              borderWidth="1px"
              borderColor={
                badgeVariant === "OUT_OF_STOCK"
                  ? "status.danger.border"
                  : isLow
                    ? "status.warn.border"
                    : "border.subtle"
              }
            >
              <Stack gap={3}>
                <Flex align="flex-start" justify="space-between" gap={2}>
                  <Stack gap={0.5} minW={0}>
                    <Text fontSize="14px" fontWeight="700" color="fg.default">
                      {material.name}
                    </Text>
                    <Text fontSize="12px" color="fg.muted">
                      {CATEGORY_LABEL[material.category]} · {material.color}
                    </Text>
                  </Stack>
                  <StatusBadge variant={badgeVariant} size="sm" />
                </Flex>

                <Flex align="center" justify="space-between" gap={2} fontSize="12px">
                  <Text color="fg.muted" className="tabular-nums">
                    Min {formatQuantity(material.minStock, material.unit)}
                  </Text>
                  <Text fontWeight="600" color="fg.default" className="tabular-nums">
                    {formatRupiah(material.unitCost)}/{material.unit}
                  </Text>
                </Flex>

                <Flex align="center" justify="space-between" gap={2} wrap="wrap" pt={1}>
                  <QuickStockOpnameControl
                    material={material}
                    disabled={pendingDeltaId === material.id}
                    onAdjust={(delta) => onQuickAdjust(material, delta)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    minH="44px"
                    px={3.5}
                    rounded="12px"
                    variant="plain"
                    className="glass-dash-chip"
                    color="fg.default"
                    onClick={() => onEdit(material)}
                  >
                    <Flex align="center" gap={1.5}>
                      <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                      <Text as="span" fontSize="12px" fontWeight="600">
                        Edit
                      </Text>
                    </Flex>
                  </Button>
                </Flex>
              </Stack>
            </Box>
          )
        })}
      </Stack>
    </>
  )
}
