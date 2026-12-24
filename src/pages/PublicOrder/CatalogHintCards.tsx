import {
  Box,
  Button,
  Flex,
  Heading,
  Image,
  Separator,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowDown, Flower2, Package, Sparkles } from "lucide-react"
import { lazy, Suspense, useMemo, useState } from "react"
import type { CatalogItemType, CraftType } from "../../api/types"
import { formatRupiah } from "../../utils/format"
import { buildImageKitSrcSet, optimizeImageKitUrl } from "../../utils/imageUrl"
import type { CatalogSummaryItem } from "./CatalogDetailDialog"
import { CustomBouquetTray, type CustomDraftItem } from "./CustomBouquetTray"

const CatalogDetailDialog = lazy(() =>
  import("./CatalogDetailDialog").then((m) => ({ default: m.CatalogDetailDialog }))
)
const CustomFlowerDialog = lazy(() =>
  import("./CustomFlowerDialog").then((m) => ({ default: m.CustomFlowerDialog }))
)

const FILTER_OPTIONS: { key: "ALL" | CatalogItemType; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "PACKAGE", label: "Paket Jadi" },
  { key: "CENTERPIECE", label: "Bunga Utama" },
  { key: "FILLER", label: "Filler" },
]

const CRAFT_TYPE_LABEL: Record<CraftType, string> = {
  CROCHET: "Crochet",
  PIPEWIRE: "Pipewire",
  ARTIFICIAL: "Artificial",
  MIXED: "Campuran",
}

function formatCatalogPrice(item: CatalogSummaryItem): string {
  const base = formatRupiah(item.sellingPrice)
  if (item.name.startsWith("Single Lily")) return `Mulai ${base}`
  if (item.stemsPerPack > 1) return `${base} / ${item.stemsPerPack} tangkai`
  return base
}

export interface CatalogHintCardsProps {
  items: CatalogSummaryItem[]
  customDraft: CustomDraftItem[]
  customWrappingColor: string | null
  customCardText: string
  onAddPackageToCart: (item: CatalogSummaryItem, wrappingColor: string, qty: number) => void
  onScrollToBudgetRequest: () => void
  onSaveCustomFlower: (item: CatalogSummaryItem, color: string, qty: number) => void
  onUpdateCustomQty: (draftId: string, delta: number) => void
  onRemoveCustomItem: (draftId: string) => void
  onClearCustomDraft: () => void
  onCustomWrappingChange: (color: string) => void
  onCustomCardTextChange: (text: string) => void
  onCommitCustomBouquet: () => void
}

export function CatalogHintCards({
  items,
  customDraft,
  customWrappingColor,
  customCardText,
  onAddPackageToCart,
  onScrollToBudgetRequest,
  onSaveCustomFlower,
  onUpdateCustomQty,
  onRemoveCustomItem,
  onClearCustomDraft,
  onCustomWrappingChange,
  onCustomCardTextChange,
  onCommitCustomBouquet,
}: CatalogHintCardsProps) {
  const [filter, setFilter] = useState<"ALL" | CatalogItemType>("ALL")
  const [activePackage, setActivePackage] = useState<CatalogSummaryItem | null>(null)
  const [activeFlower, setActiveFlower] = useState<CatalogSummaryItem | null>(null)

  const packages = useMemo(() => items.filter((item) => item.itemType === "PACKAGE"), [items])
  const centerpieces = useMemo(
    () => items.filter((item) => item.itemType === "CENTERPIECE"),
    [items]
  )
  const fillers = useMemo(() => items.filter((item) => item.itemType === "FILLER"), [items])
  const customFlowers = useMemo(
    () =>
      filter === "CENTERPIECE"
        ? centerpieces
        : filter === "FILLER"
          ? fillers
          : [...centerpieces, ...fillers],
    [filter, centerpieces, fillers]
  )

  if (items.length === 0) return null

  const showPackages = filter === "ALL" || filter === "PACKAGE"
  const showCustomSection =
    filter === "ALL" || filter === "CENTERPIECE" || filter === "FILLER"

  const renderFlowerGrid = (title: string, list: CatalogSummaryItem[]) => {
    if (list.length === 0) return null
    return (
      <Stack gap={3}>
        <Text
          fontSize="12px"
          fontWeight="700"
          letterSpacing="0.08em"
          textTransform="uppercase"
          color="fg.muted"
        >
          {title}
        </Text>
        <SimpleGrid columns={{ base: 2, sm: 3, md: 4, lg: 3 }} gap={{ base: 2.5, sm: 3.5, md: 4 }}>
          {list.map((flower) => (
            <Button
              key={flower.id}
              type="button"
              variant="ghost"
              h="auto"
              p={{ base: 2.5, md: 3 }}
              display="flex"
              flexDirection="column"
              alignItems="center"
              textAlign="center"
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              borderRadius="20px"
              boxShadow="soft"
              whiteSpace="normal"
              onClick={() => setActiveFlower(flower)}
              css={{
                transition: "transform 180ms cubic-bezier(0.23, 1, 0.32, 1)",
                "&:active": { transform: "scale(0.97)" },
                "@media (hover: hover) and (pointer: fine)": {
                  "&:hover": { transform: "translateY(-2px)", borderColor: "#8EA66B" },
                },
              }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "2px",
              }}
            >
              <Flex
                boxSize={{ base: "88px", md: "96px" }}
                borderRadius="full"
                bg="bg.subtle"
                borderWidth="2px"
                borderColor="border.subtle"
                overflow="hidden"
                align="center"
                justify="center"
                mb={2.5}
              >
                {flower.imageUrl ? (
                  <Image
                    src={optimizeImageKitUrl(flower.imageUrl, 200, 75)}
                    alt={flower.name}
                    width={96}
                    height={96}
                    loading="lazy"
                    decoding="async"
                    w="full"
                    h="full"
                    objectFit="cover"
                  />
                ) : (
                  <Flower2 size={26} strokeWidth={1.6} color="#4A5A35" aria-hidden="true" />
                )}
              </Flex>
              <Text fontSize="13px" fontWeight="700" color="fg.default" lineHeight="1.25">
                {flower.name}
              </Text>
              <Text fontSize="12px" color="fg.muted" className="tabular-nums" mt={0.5}>
                {formatCatalogPrice(flower)}
              </Text>
            </Button>
          ))}
        </SimpleGrid>
      </Stack>
    )
  }

  return (
    <Stack gap={{ base: 7, md: 9 }}>
      {/* Editorial centered divider header */}
      <Flex align="center" gap={{ base: 3, md: 6 }}>
        <Separator flex={1} borderColor="border.subtle" />
        <Heading
          as="h2"
          fontFamily="display"
          fontSize={{ base: "15px", sm: "18px", md: "22px" }}
          fontWeight="600"
          letterSpacing="0.08em"
          textTransform="uppercase"
          color="fg.default"
          textAlign="center"
          whiteSpace={{ base: "normal", sm: "nowrap" }}
        >
          Katalog Buket &amp; Bunga
        </Heading>
        <Separator flex={1} borderColor="border.subtle" />
      </Flex>

      {/* Filter pills (horizontal swipe rail on mobile) + quick budget CTA */}
      <Flex
        direction={{ base: "column", md: "row" }}
        align={{ base: "stretch", md: "center" }}
        justify="space-between"
        gap={3}
      >
        <Flex
          align="center"
          gap={2}
          flexWrap={{ base: "nowrap", md: "wrap" }}
          className="scroll-rail"
          pb={{ base: 0.5, md: 0 }}
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key
            return (
              <Button
                key={opt.key}
                type="button"
                size="sm"
                minH="42px"
                px={4}
                flexShrink={0}
                rounded="full"
                className={active ? undefined : "glass-btn-light"}
                bg={active ? "brand.solid" : undefined}
                color={active ? "white" : "fg.muted"}
                borderWidth="1px"
                borderColor={active ? "brand.solid" : "border.subtle"}
                fontWeight="600"
                onClick={() => setFilter(opt.key)}
                _hover={{ bg: active ? "brand.solid" : undefined, color: active ? "white" : "fg.default" }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "2px",
                }}
              >
                {opt.label}
              </Button>
            )
          })}
        </Flex>

        <Flex align="center" gap={2} wrap="wrap" justify={{ base: "flex-start", md: "flex-end" }}>
          {filter === "PACKAGE" && customDraft.length > 0 && (
            <Button
              type="button"
              size="sm"
              minH="42px"
              px={4}
              rounded="full"
              className="glass-sage"
              color="status.safe.fg"
              borderWidth="1px"
              fontWeight="700"
              onClick={() => setFilter("CENTERPIECE")}
            >
              {customDraft.length} jenis di Rakitan Custom
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            minH="42px"
            px={4}
            rounded="full"
            bg="status.warn.bg"
            color="status.warn.fg"
            borderWidth="1px"
            borderColor="status.warn.border"
            fontWeight="600"
            onClick={onScrollToBudgetRequest}
          >
            <Flex align="center" gap={1.5}>
              <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="13px">
                Minta sesuai budget
              </Text>
            </Flex>
          </Button>
        </Flex>
      </Flex>

      {/* Ready-to-Order Bouquet Grid */}
      {showPackages && packages.length > 0 && (
        <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap={{ base: 3, sm: 4, md: 6 }}>
          {packages.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              h="auto"
              p={0}
              display="flex"
              flexDirection="column"
              alignItems="stretch"
              textAlign="center"
              borderRadius="20px"
              whiteSpace="normal"
              onClick={() => setActivePackage(item)}
              css={{
                transition: "transform 180ms cubic-bezier(0.23, 1, 0.32, 1)",
                "&:active": { transform: "scale(0.98)" },
                "@media (hover: hover) and (pointer: fine)": {
                  "&:hover": { transform: "translateY(-3px)" },
                },
              }}
              _hover={{ bg: "transparent" }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "4px",
              }}
            >
              <Box
                aspectRatio="4 / 5"
                w="full"
                borderRadius="20px"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                boxShadow="soft"
                overflow="hidden"
                display="flex"
                alignItems="center"
                justifyContent="center"
                mb={3}
              >
                {item.imageUrl ? (
                  <Image
                    src={optimizeImageKitUrl(item.imageUrl, 480, 76)}
                    srcSet={buildImageKitSrcSet(item.imageUrl, [320, 480, 720], 76)}
                    sizes="(max-width: 767px) 46vw, (max-width: 1023px) 30vw, 23vw"
                    alt={item.name}
                    width={400}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    w="full"
                    h="full"
                    objectFit="cover"
                  />
                ) : (
                  <Stack align="center" gap={2.5} p={4}>
                    <Package size={28} strokeWidth={1.6} color="#4A5A35" aria-hidden="true" />
                    <Text fontSize="11px" fontWeight="600" color="fg.muted">
                      {CRAFT_TYPE_LABEL[item.craftType]}
                    </Text>
                  </Stack>
                )}
              </Box>

              <Text
                fontSize="13px"
                fontWeight="700"
                letterSpacing="0.06em"
                textTransform="uppercase"
                color="fg.default"
                lineHeight="1.3"
              >
                {item.name}
              </Text>
              <Text fontSize="13px" color="fg.muted" className="tabular-nums" mt={0.5}>
                {formatCatalogPrice(item)}
              </Text>
            </Button>
          ))}
        </SimpleGrid>
      )}

      {/* Custom Bouquet Builder + Temporary Staging Container */}
      {showCustomSection && customFlowers.length > 0 && (
        <Stack id="custom-bouquet" scrollMarginTop="96px" gap={6} pt={showPackages ? 4 : 0}>
          {showPackages && (
            <Flex align="center" gap={{ base: 3, md: 6 }}>
              <Separator flex={1} borderColor="border.subtle" />
              <Heading
                as="h3"
                fontFamily="display"
                fontSize={{ base: "17px", md: "20px" }}
                fontWeight="600"
                letterSpacing="0.06em"
                textTransform="uppercase"
                color="fg.default"
                textAlign="center"
              >
                Rakit Custom Bouquet
              </Heading>
              <Separator flex={1} borderColor="border.subtle" />
            </Flex>
          )}

          <Text textAlign="center" fontSize="13px" color="fg.muted" maxW="60ch" mx="auto">
            Pilih satu atau banyak bunga beserta warnanya untuk disimpan sementara di{" "}
            <Text as="span" fontWeight="700" color="fg.default">
              Rakitan Custom
            </Text>
            , lalu tentukan warna wrapping sebelum memasukkannya ke keranjang belanja.
          </Text>

          {customDraft.length > 0 && (
            <Flex display={{ base: "flex", lg: "none" }} justify="center">
              <Button
                type="button"
                size="sm"
                minH="42px"
                px={4}
                rounded="full"
                className="glass-sage"
                color="status.safe.fg"
                borderWidth="1px"
                fontWeight="700"
                onClick={() =>
                  document
                    .getElementById("custom-bouquet-tray")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
              >
                <Flex align="center" gap={1.5}>
                  <Text as="span" fontSize="12px">
                    Lihat Rakitan Custom ({customDraft.length} jenis) &amp; Pilih Wrapping
                  </Text>
                  <ArrowDown size={14} strokeWidth={2} aria-hidden="true" />
                </Flex>
              </Button>
            </Flex>
          )}

          <SimpleGrid columns={{ base: 1, lg: 12 }} gap={{ base: 6, lg: 7 }} alignItems="start">
            <Stack gridColumn={{ lg: "span 7" }} gap={6} minW={0}>
              {(filter === "ALL" || filter === "CENTERPIECE") &&
                renderFlowerGrid("Bunga Utama (Centerpiece)", centerpieces)}
              {(filter === "ALL" || filter === "FILLER") &&
                renderFlowerGrid("Bunga Pendamping (Filler)", fillers)}
            </Stack>

            <Box gridColumn={{ lg: "span 5" }} minW={0}>
              <CustomBouquetTray
                items={customDraft}
                wrappingColor={customWrappingColor}
                cardText={customCardText}
                onWrappingColorChange={onCustomWrappingChange}
                onCardTextChange={onCustomCardTextChange}
                onUpdateQty={onUpdateCustomQty}
                onRemoveItem={onRemoveCustomItem}
                onClearAll={onClearCustomDraft}
                onCommitToOrderDetail={onCommitCustomBouquet}
              />
            </Box>
          </SimpleGrid>
        </Stack>
      )}

      <Text textAlign="center" fontSize="12px" color="fg.muted">
        Minimal 2 bunga/buket · Jasa &amp; wrapping Rp20.000–Rp30.000 · Kartu ucapan gratis ·
        Bisa request jenis bunga di luar katalog
      </Text>

      {activePackage && (
        <Suspense fallback={null}>
          <CatalogDetailDialog
            item={activePackage}
            open={Boolean(activePackage)}
            onClose={() => setActivePackage(null)}
            onAddToCart={onAddPackageToCart}
          />
        </Suspense>
      )}

      {activeFlower && (
        <Suspense fallback={null}>
          <CustomFlowerDialog
            item={activeFlower}
            open={Boolean(activeFlower)}
            onClose={() => setActiveFlower(null)}
            onSaveToCustomTray={onSaveCustomFlower}
          />
        </Suspense>
      )}
    </Stack>
  )
}
