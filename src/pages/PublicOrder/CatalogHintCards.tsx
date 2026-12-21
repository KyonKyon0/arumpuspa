import { Badge, Box, Button, Flex, SimpleGrid, Stack, Text } from "@chakra-ui/react"
import { Flower2, Package, Plus, Sparkles } from "lucide-react"
import type { CatalogItemType, CraftType, PublicStoreResponse } from "../../api/types"

type CatalogHintItem = PublicStoreResponse["catalogSummary"][number]

const ITEM_TYPE_LABEL: Record<CatalogItemType, string> = {
  PACKAGE: "Paket",
  CENTERPIECE: "Bunga Utama",
  FILLER: "Filler",
}

const CRAFT_TYPE_LABEL: Record<CraftType, string> = {
  CROCHET: "Crochet",
  PIPEWIRE: "Pipewire",
  ARTIFICIAL: "Artificial",
  MIXED: "Campuran",
}

function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`
}

function buildItemSnippet(item: CatalogHintItem): string {
  if (item.itemType === "PACKAGE") {
    return `${item.name} (${formatRupiah(item.sellingPrice)})`
  }
  if (item.stemsPerPack > 1) {
    return `1 pack ${item.name} (${item.stemsPerPack} tangkai)`
  }
  return `1 tangkai ${item.name} (${CRAFT_TYPE_LABEL[item.craftType]})`
}

export interface CatalogHintCardsProps {
  items: CatalogHintItem[]
  onPickSnippet: (snippet: string) => void
}

export function CatalogHintCards({ items, onPickSnippet }: CatalogHintCardsProps) {
  if (items.length === 0) return null

  const packages = items.filter((item) => item.itemType === "PACKAGE")
  const flowers = items.filter((item) => item.itemType !== "PACKAGE")

  return (
    <Stack gap={3}>
      <Flex align="center" justify="space-between" wrap="wrap" gap={2}>
        <Flex align="center" gap={2}>
          <Flower2 size={16} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
          <Text fontSize="14px" fontWeight="700" color="fg.default">
            Acuan Katalog Toko
          </Text>
        </Flex>
        <Text fontSize="12px" color="fg.muted">
          Ketuk item untuk menambahkan ke pesan
        </Text>
      </Flex>

      {packages.length > 0 && (
        <SimpleGrid columns={{ base: 2 }} gap={2.5}>
          {packages.map((pkg) => (
            <Button
              key={pkg.id}
              type="button"
              h="auto"
              minH="58px"
              p={3}
              bg="status.safe.bg"
              color="fg.default"
              borderWidth="1px"
              borderColor="border.subtle"
              borderRadius="card"
              justifyContent="space-between"
              textAlign="left"
              whiteSpace="normal"
              onClick={() => onPickSnippet(buildItemSnippet(pkg))}
              css={{
                transition: "transform 140ms cubic-bezier(0.23, 1, 0.32, 1), background-color 140ms ease",
                "&:active": { transform: "scale(0.98)" },
                "@media (hover: hover) and (pointer: fine)": {
                  "&:hover": { backgroundColor: "#E3EBDA" },
                },
              }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "2px",
              }}
            >
              <Stack gap={0.5} minW={0}>
                <Flex align="center" gap={1.5} color="status.safe.fg">
                  <Package size={13} strokeWidth={1.75} aria-hidden="true" />
                  <Text as="span" fontSize="12px" fontWeight="600">
                    {ITEM_TYPE_LABEL[pkg.itemType]}
                  </Text>
                </Flex>
                <Text as="span" fontSize="14px" fontWeight="700" color="fg.default">
                  {pkg.name}
                </Text>
                <Text as="span" className="tabular-nums" fontSize="12px" color="fg.muted">
                  {formatRupiah(pkg.sellingPrice)}
                </Text>
              </Stack>
              <Plus size={16} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
            </Button>
          ))}
        </SimpleGrid>
      )}

      {flowers.length > 0 && (
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="card"
          p={3.5}
        >
          <Flex wrap="wrap" gap={2}>
            {flowers.map((flower) => (
              <Button
                key={flower.id}
                type="button"
                size="sm"
                h="auto"
                minH="44px"
                px={3}
                py={1.5}
                rounded="full"
                bg="bg.subtle"
                color="fg.default"
                borderWidth="1px"
                borderColor="border.subtle"
                fontWeight="500"
                onClick={() => onPickSnippet(buildItemSnippet(flower))}
                css={{
                  transition: "transform 140ms cubic-bezier(0.23, 1, 0.32, 1), background-color 140ms ease",
                  "&:active": { transform: "scale(0.97)" },
                  "@media (hover: hover) and (pointer: fine)": {
                    "&:hover": { backgroundColor: "#EDF2E4" },
                  },
                }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "2px",
                }}
              >
                <Flex align="center" gap={1.5}>
                  <Plus size={12} strokeWidth={2} color="#4A5A35" aria-hidden="true" />
                  <Text as="span" fontSize="12px" fontWeight="600">
                    {flower.name}
                  </Text>
                  <Text as="span" className="tabular-nums" fontSize="12px" color="fg.muted">
                    {formatRupiah(flower.sellingPrice)}
                    {flower.stemsPerPack > 1 ? `/${flower.stemsPerPack} tangkai` : ""}
                  </Text>
                </Flex>
              </Button>
            ))}

            <Button
              type="button"
              size="sm"
              h="auto"
              minH="44px"
              px={3}
              py={1.5}
              rounded="full"
              bg="status.warn.bg"
              color="status.warn.fg"
              borderWidth="1px"
              borderColor="status.warn.border"
              fontWeight="600"
              onClick={() =>
                onPickSnippet("Custom budget Rp80.000, nuansa biru, kartu ucapan gratis")
              }
              css={{
                transition: "transform 140ms cubic-bezier(0.23, 1, 0.32, 1)",
                "&:active": { transform: "scale(0.97)" },
              }}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "2px",
              }}
            >
              <Flex align="center" gap={1.5}>
                <Sparkles size={12} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="12px">
                  Minta sesuai budget
                </Text>
              </Flex>
            </Button>
          </Flex>

          <Flex mt={2.5} align="center" gap={2} wrap="wrap">
            <Badge
              rounded="full"
              px={2.5}
              py={0.5}
              bg="bg.canvas"
              color="fg.muted"
              borderWidth="1px"
              borderColor="border.subtle"
              textTransform="none"
              fontSize="11px"
              fontWeight="500"
            >
              Min. 2 bunga/buket · Jasa &amp; wrapping Rp20.000–Rp30.000 · Kartu ucapan gratis
            </Badge>
          </Flex>
        </Box>
      )}
    </Stack>
  )
}
