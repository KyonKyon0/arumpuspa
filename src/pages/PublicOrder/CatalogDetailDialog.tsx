import {
  Badge,
  Box,
  Button,
  Dialog,
  Flex,
  Heading,
  Image,
  Portal,
  Separator,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Flower2, Minus, Package, Plus, X } from "lucide-react"
import { useEffect, useState } from "react"
import type { CatalogItemType, CraftType, PublicStoreResponse } from "../../api/types"

export type CatalogSummaryItem = PublicStoreResponse["catalogSummary"][number]

const ITEM_TYPE_LABEL: Record<CatalogItemType, string> = {
  PACKAGE: "Paket Jadi",
  CENTERPIECE: "Bunga Utama",
  FILLER: "Filler",
}

const CRAFT_TYPE_LABEL: Record<CraftType, string> = {
  CROCHET: "Crochet",
  PIPEWIRE: "Pipewire",
  ARTIFICIAL: "Artificial",
  MIXED: "Campuran",
}

const WRAP_PALETTE = [
  { key: "Putih", dot: "#FFFFFF", border: "#D4D8CE" },
  { key: "Biru", dot: "#93C5FD", border: "#60A5FA" },
  { key: "Pink", dot: "#F9A8D4", border: "#EC4899" },
  { key: "Sage", dot: "#8EA66B", border: "#4A5A35" },
  { key: "Krem", dot: "#FDE68A", border: "#D97706" },
] as const

function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString("id-ID")}`
}

function resolveDetailSizeLabel(item: CatalogSummaryItem): string | null {
  if (item.stemsPerPack > 1) return `${item.stemsPerPack} tangkai/pack`
  const lower = item.name.toLowerCase()
  if (lower.includes("single")) return "Single"
  if (lower.includes("medium")) return "Medium"
  if (lower.includes("large")) return "Large"
  return null
}

export interface CatalogDetailDialogProps {
  item: CatalogSummaryItem | null
  open: boolean
  onClose: () => void
  onAddToCart: (item: CatalogSummaryItem, wrappingColor: string, qty: number) => void
}

export function CatalogDetailDialog({
  item,
  open,
  onClose,
  onAddToCart,
}: CatalogDetailDialogProps) {
  const [selectedColor, setSelectedColor] = useState<string>("Sage")
  const [qty, setQty] = useState(1)

  useEffect(() => {
    if (open) {
      setQty(1)
      setSelectedColor("Sage")
    }
  }, [open, item?.id])

  if (!item) return null

  const subtotal = item.sellingPrice * qty
  const isPackage = item.itemType === "PACKAGE"
  const Icon = isPackage ? Package : Flower2
  const sizeBadgeLabel = resolveDetailSizeLabel(item)

  const handleAdd = () => {
    onAddToCart(item, selectedColor, qty)
    onClose()
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      placement="center"
      size="lg"
    >
      <Portal>
        <Dialog.Backdrop className="glass-backdrop" />
        <Dialog.Positioner px={{ base: 3, md: 4 }} py={{ base: 3, md: 4 }}>
          <Dialog.Content
            bg="bg.surface"
            borderRadius={{ base: "24px", md: "28px" }}
            borderWidth="1px"
            borderColor="border.subtle"
            boxShadow="floating"
            overflowY="auto"
            maxH="calc(100dvh - 24px)"
            className="sheet-scroll"
            maxW="820px"
            w="full"
            p={{ base: 4, md: 8 }}
          >
            <Flex justify="flex-end" mb={{ base: 2, md: 0 }}>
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
                  aria-label="Tutup detail katalog"
                  _hover={{ color: "fg.default" }}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "brand.focusRing",
                    outlineOffset: "2px",
                  }}
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </Dialog.CloseTrigger>
            </Flex>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 5, md: 8 }} alignItems="center">
              {/* Left studio visual frame */}
              <Flex
                aspectRatio="4 / 5"
                maxH={{ base: "260px", sm: "340px", md: "460px" }}
                mx="auto"
                w="full"
                borderRadius="24px"
                bg={isPackage ? "status.safe.bg" : "bg.canvas"}
                borderWidth="1px"
                borderColor="border.subtle"
                align="center"
                justify="center"
                overflow="hidden"
                position="relative"
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    w="full"
                    h="full"
                    objectFit="cover"
                  />
                ) : (
                  <Stack align="center" gap={3} p={6} textAlign="center">
                    <Flex
                      w="76px"
                      h="76px"
                      borderRadius="pill"
                      bg={isPackage ? "bg.surface" : "status.danger.bg"}
                      color={isPackage ? "status.safe.fg" : "status.danger.fg"}
                      align="center"
                      justify="center"
                      borderWidth="1px"
                      borderColor="border.subtle"
                    >
                      <Icon size={34} strokeWidth={1.5} aria-hidden="true" />
                    </Flex>
                    <Text fontSize="13px" fontWeight="600" color="fg.muted">
                      {ITEM_TYPE_LABEL[item.itemType]} · {CRAFT_TYPE_LABEL[item.craftType]}
                    </Text>
                  </Stack>
                )}
              </Flex>

              {/* Right editorial detail stack (inspired by Fiorisce Buttercup) */}
              <Stack gap={4}>
                <Stack gap={1.5}>
                  <Heading
                    as="h3"
                    fontFamily="display"
                    fontSize={{ base: "26px", md: "30px" }}
                    fontWeight="600"
                    color="fg.default"
                    lineHeight="1.15"
                  >
                    {item.name}
                  </Heading>
                  <Text
                    fontFamily="mono"
                    fontSize="20px"
                    fontWeight="700"
                    color="fg.default"
                    className="tabular-nums"
                  >
                    {item.name.startsWith("Single Lily") ? "Mulai " : ""}
                    {formatRupiah(item.sellingPrice)}
                    {item.stemsPerPack > 1 ? ` / ${item.stemsPerPack} tangkai` : ""}
                  </Text>
                  <Text fontSize="13px" color="fg.muted" lineHeight="1.6">
                    {item.name.startsWith("Single Lily")
                      ? "Bunga tunggal terbungkus cellophane bening dengan pita senada. Harga mulai Rp17.000, dapat disesuaikan warna dan tambahan."
                      : isPackage
                        ? "Rangkaian buket siap pesan sesuai katalog. Pilih warna wrapping cadangan bila ingin penyesuaian dan jumlah yang dibutuhkan."
                        : "Pilih warna kertas wrapping dan jumlah yang diinginkan, lalu tambahkan ke formulir pesanan Anda."}
                  </Text>
                </Stack>

                <Separator borderColor="border.subtle" />

                <Stack gap={2}>
                  <Text
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Detail Item
                  </Text>
                  <Flex wrap="wrap" gap={2}>
                    <Badge
                      rounded="full"
                      px={3}
                      py={1}
                      bg="bg.subtle"
                      color="fg.default"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      textTransform="none"
                      fontSize="12px"
                      fontWeight="500"
                    >
                      {ITEM_TYPE_LABEL[item.itemType]}
                    </Badge>
                    <Badge
                      rounded="full"
                      px={3}
                      py={1}
                      bg="bg.subtle"
                      color="fg.default"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      textTransform="none"
                      fontSize="12px"
                      fontWeight="500"
                    >
                      {CRAFT_TYPE_LABEL[item.craftType]}
                    </Badge>
                    {sizeBadgeLabel && (
                      <Badge
                        rounded="full"
                        px={3}
                        py={1}
                        bg="bg.subtle"
                        color="fg.default"
                        borderWidth="1px"
                        borderColor="border.subtle"
                        textTransform="none"
                        fontSize="12px"
                        fontWeight="500"
                      >
                        {sizeBadgeLabel}
                      </Badge>
                    )}
                  </Flex>
                </Stack>

                <Stack gap={2}>
                  <Text
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Warna Wrapping
                  </Text>
                  <Flex wrap="wrap" gap={2}>
                    {WRAP_PALETTE.map((option) => {
                      const active = selectedColor === option.key
                      return (
                        <Button
                          key={option.key}
                          type="button"
                          size="sm"
                          minH="40px"
                          px={3}
                          rounded="full"
                          bg={active ? "status.safe.bg" : "bg.surface"}
                          color="fg.default"
                          borderWidth="1px"
                          borderColor={active ? "brand.focusRing" : "border.subtle"}
                          fontWeight={active ? "700" : "500"}
                          onClick={() => setSelectedColor(option.key)}
                        >
                          <Flex align="center" gap={2}>
                            <Box
                              w="10px"
                              h="10px"
                              borderRadius="pill"
                              bg={option.dot}
                              borderWidth="1px"
                              borderColor={option.border}
                            />
                            <Text as="span" fontSize="12px">
                              {option.key}
                            </Text>
                          </Flex>
                        </Button>
                      )
                    })}
                  </Flex>
                </Stack>

                <Stack gap={2}>
                  <Text
                    fontSize="11px"
                    fontWeight="700"
                    letterSpacing="0.08em"
                    textTransform="uppercase"
                    color="fg.muted"
                  >
                    Jumlah
                  </Text>
                  <Flex align="center" gap={4} wrap="wrap">
                    <Flex
                      align="center"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      borderRadius="pill"
                      bg="bg.surface"
                      p={0.5}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        minW="40px"
                        minH="40px"
                        p={0}
                        rounded="full"
                        aria-label="Kurangi jumlah"
                        disabled={qty <= 1}
                        onClick={() => setQty((n) => Math.max(1, n - 1))}
                      >
                        <Minus size={15} strokeWidth={2} aria-hidden="true" />
                      </Button>
                      <Text
                        minW="36px"
                        textAlign="center"
                        fontWeight="700"
                        fontSize="14px"
                        className="tabular-nums"
                      >
                        {qty}
                      </Text>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        minW="40px"
                        minH="40px"
                        p={0}
                        rounded="full"
                        aria-label="Tambah jumlah"
                        onClick={() => setQty((n) => n + 1)}
                      >
                        <Plus size={15} strokeWidth={2} aria-hidden="true" />
                      </Button>
                    </Flex>

                    <Text fontSize="13px" color="fg.muted" className="tabular-nums">
                      Subtotal:{" "}
                      <Text as="span" fontWeight="700" color="fg.default">
                        {formatRupiah(subtotal)}
                      </Text>
                    </Text>
                  </Flex>
                </Stack>

                <Button
                  type="button"
                  w="full"
                  minH="48px"
                  rounded="full"
                  bg="brand.solid"
                  color="white"
                  fontWeight="700"
                  onClick={handleAdd}
                  _hover={{ opacity: 0.94 }}
                >
                  <Flex align="center" gap={2}>
                    <Plus size={16} strokeWidth={2} aria-hidden="true" />
                    <Text as="span" fontSize="14px">
                      Tambahkan ke Keranjang
                    </Text>
                  </Flex>
                </Button>

                <Flex align="center" gap={2}>
                  <Box w="8px" h="8px" borderRadius="pill" bg="garden.sage" flexShrink={0} />
                  <Text fontSize="12px" color="fg.muted">
                    Stok &amp; biaya jasa merangkai dicek ulang penjual sebelum konfirmasi.
                  </Text>
                </Flex>
              </Stack>
            </SimpleGrid>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
