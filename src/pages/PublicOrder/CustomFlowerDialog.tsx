import {
  Badge,
  Box,
  Button,
  Dialog,
  Field,
  Flex,
  Heading,
  Image,
  Input,
  Portal,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Flower2, Minus, Plus, X } from "lucide-react"
import { useEffect, useState } from "react"
import { formatRupiah } from "../../utils/format"
import type { CatalogSummaryItem } from "./CatalogDetailDialog"

export const FLOWER_COLOR_OPTIONS = [
  { key: "Pink", dot: "#F4A7C1", border: "#DB7A9C" },
  { key: "Merah", dot: "#D62828", border: "#A31D1D" },
  { key: "Putih", dot: "#FFFFFF", border: "#D4D8CE" },
  { key: "Biru", dot: "#60A5FA", border: "#2563EB" },
  { key: "Ungu", dot: "#A78BFA", border: "#7C3AED" },
  { key: "Kuning", dot: "#FACC15", border: "#CA8A04" },
  { key: "Peach", dot: "#FDBA74", border: "#EA580C" },
  { key: "Krem", dot: "#FDE68A", border: "#D97706" },
] as const

export interface CustomFlowerDialogProps {
  item: CatalogSummaryItem | null
  open: boolean
  onClose: () => void
  onSaveToCustomTray: (item: CatalogSummaryItem, color: string, qty: number) => void
}

export function CustomFlowerDialog({
  item,
  open,
  onClose,
  onSaveToCustomTray,
}: CustomFlowerDialogProps) {
  const [selectedColor, setSelectedColor] = useState<string>("Pink")
  const [customColor, setCustomColor] = useState<string>("")
  const [qty, setQty] = useState(1)

  useEffect(() => {
    if (open && item) {
      setQty(1)
      setCustomColor("")
      if (item.name === "Rose") setSelectedColor("Merah")
      else if (item.name === "Daffodil") setSelectedColor("Ungu")
      else if (item.name === "Forget Me Not") setSelectedColor("Biru")
      else if (item.name === "Cala Lily" || item.name === "Mini Daffodil") setSelectedColor("Putih")
      else setSelectedColor("Pink")
    }
  }, [open, item])

  if (!item) return null

  const effectiveColor = customColor.trim() || selectedColor
  const subtotal = item.sellingPrice * qty
  const unitLabel = item.stemsPerPack > 1 ? `${item.stemsPerPack} tangkai/pack` : "per tangkai"

  const handleConfirm = () => {
    onSaveToCustomTray(item, effectiveColor, qty)
    onClose()
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      placement="center"
      size="md"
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
            maxW="480px"
            w="full"
            p={{ base: 4, md: 6 }}
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Badge
                rounded="full"
                px={3}
                py={1}
                bg="status.safe.bg"
                color="status.safe.fg"
                borderWidth="1px"
                borderColor="border.subtle"
                textTransform="none"
                fontSize="12px"
                fontWeight="600"
              >
                {item.itemType === "CENTERPIECE" ? "Bunga Utama" : "Filler Flower"}
              </Badge>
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
                  aria-label="Tutup pemilih bunga"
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

            <Stack gap={5}>
              <Flex align="center" gap={4}>
                <Flex
                  boxSize="88px"
                  flexShrink={0}
                  borderRadius="full"
                  bg="bg.subtle"
                  borderWidth="2px"
                  borderColor="border.subtle"
                  overflow="hidden"
                  align="center"
                  justify="center"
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
                    <Flower2 size={30} strokeWidth={1.6} color="#4A5A35" aria-hidden="true" />
                  )}
                </Flex>

                <Stack gap={1} minW={0}>
                  <Heading
                    as="h3"
                    fontFamily="display"
                    fontSize="24px"
                    fontWeight="600"
                    color="fg.default"
                    lineHeight="1.15"
                  >
                    {item.name}
                  </Heading>
                  <Text
                    fontFamily="mono"
                    fontSize="16px"
                    fontWeight="700"
                    color="fg.default"
                    className="tabular-nums"
                  >
                    {formatRupiah(item.sellingPrice)}{" "}
                    <Text as="span" fontFamily="body" fontSize="12px" fontWeight="500" color="fg.muted">
                      / {unitLabel}
                    </Text>
                  </Text>
                  <Text fontSize="12px" color="fg.muted">
                    Warna wrapping dipilih nanti setelah semua bunga terkumpul.
                  </Text>
                </Stack>
              </Flex>

              <Separator borderColor="border.subtle" />

              <Stack gap={2.5}>
                <Text
                  fontSize="11px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  Pilih Warna Bunga
                </Text>
                <Flex wrap="wrap" gap={2}>
                  {FLOWER_COLOR_OPTIONS.map((option) => {
                    const active = !customColor.trim() && selectedColor === option.key
                    return (
                      <Button
                        key={option.key}
                        type="button"
                        size="sm"
                        minH="44px"
                        px={3.5}
                        rounded="full"
                        bg={active ? "status.safe.bg" : "bg.surface"}
                        color="fg.default"
                        borderWidth="1px"
                        borderColor={active ? "brand.focusRing" : "border.subtle"}
                        fontWeight={active ? "700" : "500"}
                        onClick={() => {
                          setSelectedColor(option.key)
                          setCustomColor("")
                        }}
                      >
                        <Flex align="center" gap={2}>
                          <Box
                            w="11px"
                            h="11px"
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

                <Field.Root mt={1}>
                  <Field.Label fontSize="12px" fontWeight="600" color="fg.muted">
                    Atau tulis warna lain (opsional)
                  </Field.Label>
                  <Input
                    type="text"
                    placeholder="Contoh: lilac muda, sage, maroon..."
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    bg="bg.subtle"
                    borderColor="border.subtle"
                    borderRadius="input"
                    minH="44px"
                    fontSize={{ base: "16px", md: "13px" }}
                    _focusVisible={{
                      borderColor: "brand.focusRing",
                      boxShadow: "0 0 0 1px #4A5A35",
                    }}
                  />
                </Field.Root>
              </Stack>

              <Stack gap={2}>
                <Text
                  fontSize="11px"
                  fontWeight="700"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  color="fg.muted"
                >
                  Jumlah {item.stemsPerPack > 1 ? "Pack" : "Tangkai"}
                </Text>
                <Flex align="center" justify="space-between" gap={4} wrap="wrap">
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
                      minW="44px"
                      minH="44px"
                      p={0}
                      rounded="full"
                      aria-label="Kurangi jumlah bunga"
                      disabled={qty <= 1}
                      onClick={() => setQty((n) => Math.max(1, n - 1))}
                    >
                      <Minus size={15} strokeWidth={2} aria-hidden="true" />
                    </Button>
                    <Text
                      minW="38px"
                      textAlign="center"
                      fontWeight="700"
                      fontSize="15px"
                      className="tabular-nums"
                    >
                      {qty}
                    </Text>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      minW="44px"
                      minH="44px"
                      p={0}
                      rounded="full"
                      aria-label="Tambah jumlah bunga"
                      onClick={() => setQty((n) => n + 1)}
                    >
                      <Plus size={15} strokeWidth={2} aria-hidden="true" />
                    </Button>
                  </Flex>

                  <Stack gap={0} align="flex-end">
                    <Text fontSize="11px" color="fg.muted">
                      Subtotal bunga
                    </Text>
                    <Text fontFamily="mono" fontSize="17px" fontWeight="700" className="tabular-nums">
                      {formatRupiah(subtotal)}
                    </Text>
                  </Stack>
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
                onClick={handleConfirm}
                _hover={{ opacity: 0.94 }}
                _focusVisible={{
                  outline: "2px solid",
                  outlineColor: "brand.focusRing",
                  outlineOffset: "2px",
                }}
              >
                <Flex align="center" gap={2}>
                  <Plus size={16} strokeWidth={2} aria-hidden="true" />
                  <Text as="span" fontSize="14px">
                    Simpan ke Rakitan Custom
                  </Text>
                </Flex>
              </Button>
            </Stack>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
