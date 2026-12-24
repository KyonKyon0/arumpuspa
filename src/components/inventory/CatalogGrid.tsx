import {
  Badge,
  Box,
  Button,
  Dialog,
  Flex,
  Image,
  Portal,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Clock, Flower2, Layers, Pencil, X, ZoomIn } from "lucide-react"
import { useState } from "react"
import type { CatalogItemDTO, CatalogItemType } from "../../api/types"
import { formatQuantity, formatRupiah } from "../../utils/format"
import { buildImageKitSrcSet, optimizeImageKitUrl } from "../../utils/imageUrl"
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
  const [previewItem, setPreviewItem] = useState<CatalogItemDTO | null>(null)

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
    <>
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
              <Button
                type="button"
                variant="plain"
                position="relative"
                h="156px"
                w="full"
                overflow="hidden"
                cursor="zoom-in"
                p={0}
                borderRadius={0}
                bg="bg.subtle"
                display="block"
                textAlign="left"
                aria-label={`Perbesar foto ${item.name}`}
                onClick={() => setPreviewItem(item)}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "-2px",
                }}
              >
                <Image
                  src={optimizeImageKitUrl(item.imageUrl, 480, 76)}
                  srcSet={buildImageKitSrcSet(item.imageUrl, [360, 560], 76)}
                  sizes="(max-width: 767px) 92vw, (max-width: 1279px) 46vw, 30vw"
                  alt={item.name}
                  loading="lazy"
                  decoding="async"
                  h="full"
                  w="full"
                  objectFit="cover"
                  css={{
                    transition: "transform 260ms cubic-bezier(0.23, 1, 0.32, 1)",
                    "@media (hover: hover) and (pointer: fine)": {
                      "button:hover &": { transform: "scale(1.04)" },
                    },
                  }}
                />
                <Flex
                  position="absolute"
                  right="10px"
                  bottom="10px"
                  align="center"
                  gap={1.5}
                  px={2.5}
                  h="30px"
                  rounded="full"
                  className="glass-nav-dark"
                  color="white"
                  fontSize="11px"
                  fontWeight="600"
                  pointerEvents="none"
                >
                  <ZoomIn size={13} strokeWidth={2} aria-hidden="true" />
                  <Text as="span">Lihat Foto</Text>
                </Flex>
              </Button>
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

      {/* Lightbox modal for full uncropped catalog photo (works with local & DB/CDN imageUrl) */}
      <Dialog.Root
        open={Boolean(previewItem)}
        onOpenChange={(details) => {
          if (!details.open) setPreviewItem(null)
        }}
        placement="center"
        size="lg"
      >
        <Portal>
          <Dialog.Backdrop className="glass-backdrop" />
          <Dialog.Positioner p={{ base: 3, md: 5 }}>
            <Dialog.Content
              bg="bg.surface"
              borderRadius={{ base: "22px", md: "26px" }}
              borderWidth="1px"
              borderColor="border.subtle"
              boxShadow="floating"
              maxW="680px"
              w="full"
              maxH="calc(100dvh - 24px)"
              overflowY="auto"
              className="sheet-scroll"
              p={{ base: 4, md: 5 }}
            >
              {previewItem && (
                <Stack gap={3.5}>
                  <Flex align="center" justify="space-between" gap={3}>
                    <Stack gap={0} minW={0}>
                      <Dialog.Title
                        fontFamily="display"
                        fontSize={{ base: "18px", md: "21px" }}
                        fontWeight="600"
                        color="fg.default"
                      >
                        {previewItem.name}
                      </Dialog.Title>
                      <Text fontSize="12px" color="fg.muted" className="tabular-nums">
                        {TYPE_LABEL[previewItem.itemType]} · {previewItem.craftType} ·{" "}
                        {formatRupiah(previewItem.sellingPrice)}
                      </Text>
                    </Stack>

                    <Dialog.CloseTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        minW="44px"
                        minH="44px"
                        p={0}
                        rounded="full"
                        className="glass-btn-light"
                        borderWidth="1px"
                        color="fg.muted"
                        aria-label="Tutup pratinjau foto"
                      >
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </Dialog.CloseTrigger>
                  </Flex>

                  {previewItem.imageUrl && (
                    <Flex
                      w="full"
                      bg="bg.subtle"
                      borderRadius="18px"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      overflow="hidden"
                      align="center"
                      justify="center"
                      p={2}
                    >
                      <Image
                        src={optimizeImageKitUrl(previewItem.imageUrl, 1200, 84)}
                        alt={previewItem.name}
                        maxH="72dvh"
                        w="auto"
                        maxW="full"
                        objectFit="contain"
                        borderRadius="14px"
                      />
                    </Flex>
                  )}
                </Stack>
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  )
}
