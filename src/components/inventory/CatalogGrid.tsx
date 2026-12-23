import {
  Badge,
  Box,
  Button,
  Flex,
  Image,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Clock, Flower2, Layers, Pencil } from "lucide-react"
import type { CatalogItemType } from "../../api/types"
import { formatQuantity, formatRupiah } from "../../utils/format"
import { EmptyStateCard } from "../ui/EmptyStateCard"
import type { CatalogGridProps } from "./types"

const TYPE_LABEL: Record<CatalogItemType, string> = {
  PACKAGE: "Paket Jadi",
  CENTERPIECE: "Bunga Utama",
  FILLER: "Filler",
}

export function CatalogGrid({
  items,
  materialById,
  isLoading,
  onEdit,
}: CatalogGridProps) {
  if (isLoading) {
    return (
      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={4}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} height="220px" borderRadius="20px" />
        ))}
      </SimpleGrid>
    )
  }

  if (items.length === 0) {
    return (
      <EmptyStateCard
        icon={Flower2}
        title="Katalog masih kosong"
        description="Tambahkan paket buket atau bunga satuan beserta resep bahan (BOM) agar agen AI bisa meracik pesanan."
      />
    )
  }

  return (
    <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap={4}>
      {items.map((item) => (
        <Box
          key={item.id}
          className="glass-dash-pane"
          borderRadius="20px"
          overflow="hidden"
          display="flex"
          flexDirection="column"
        >
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt={item.name}
              h="140px"
              w="full"
              objectFit="cover"
            />
          ) : (
            <Flex
              h="100px"
              align="center"
              justify="center"
              bg="status.safe.bg"
              color="status.safe.fg"
            >
              <Flower2 size={28} strokeWidth={1.5} aria-hidden="true" />
            </Flex>
          )}

          <Stack p={4} gap={3} flex="1" justify="space-between">
            <Stack gap={1.5}>
              <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                <Badge
                  rounded="full"
                  px={2.5}
                  py={0.5}
                  bg="bg.subtle"
                  color="fg.default"
                  fontSize="11px"
                  fontWeight="600"
                  textTransform="none"
                >
                  {TYPE_LABEL[item.itemType]} · {item.craftType}
                </Badge>
                {!item.isActive && (
                  <Badge
                    rounded="full"
                    px={2}
                    py={0.5}
                    bg="status.warn.bg"
                    color="status.warn.fg"
                    fontSize="11px"
                    textTransform="none"
                  >
                    Nonaktif
                  </Badge>
                )}
              </Flex>

              <Text fontSize="15px" fontWeight="700" color="fg.default">
                {item.name}
              </Text>

              <Text
                fontSize="16px"
                fontWeight="700"
                color="status.safe.fg"
                className="tabular-nums"
              >
                {formatRupiah(item.sellingPrice)}
                {item.stemsPerPack > 1 ? ` / pack (${item.stemsPerPack} tangkai)` : ""}
              </Text>

              <Flex align="center" gap={3} fontSize="12px" color="fg.muted" wrap="wrap">
                <Flex align="center" gap={1}>
                  <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                  <Text as="span" className="tabular-nums">
                    {item.craftMinutes} mnt
                  </Text>
                </Flex>
                <Flex align="center" gap={1}>
                  <Layers size={13} strokeWidth={1.75} aria-hidden="true" />
                  <Text as="span" className="tabular-nums">
                    {item.bomRecipe.length} bahan BOM
                  </Text>
                </Flex>
              </Flex>

              {item.bomRecipe.length > 0 && (
                <Stack gap={1} pt={1}>
                  {item.bomRecipe.slice(0, 3).map((bom) => {
                    const mat = materialById[bom.materialId]
                    return (
                      <Text key={bom.materialId} fontSize="11px" color="fg.muted">
                        • {mat ? mat.name : bom.materialId}:{" "}
                        {mat ? formatQuantity(bom.qtyNeeded, mat.unit) : bom.qtyNeeded}
                      </Text>
                    )
                  })}
                </Stack>
              )}
            </Stack>

            <Button
              type="button"
              size="sm"
              minH="42px"
              w="full"
              rounded="12px"
              variant="plain"
              className="glass-dash-chip"
              color="fg.default"
              onClick={() => onEdit(item)}
            >
              <Flex align="center" gap={1.5}>
                <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="12px" fontWeight="600">
                  Edit Item &amp; BOM
                </Text>
              </Flex>
            </Button>
          </Stack>
        </Box>
      ))}
    </SimpleGrid>
  )
}
