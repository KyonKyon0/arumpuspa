import {
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  Image,
  Input,
  Separator,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowDownRight, Flower2, Minus, Plus, Send, Trash2 } from "lucide-react"
import { StatusBadge } from "../../components/ui/StatusBadge"
import { formatRupiah } from "../../utils/format"
import type { CatalogSummaryItem } from "./CatalogDetailDialog"

export interface CustomDraftItem {
  id: string
  item: CatalogSummaryItem
  color: string
  qty: number
}

const WRAPPING_COLORS = [
  { key: "Krem", dot: "#FDE68A", border: "#D97706" },
  { key: "Putih", dot: "#FFFFFF", border: "#D4D8CE" },
  { key: "Pink", dot: "#F9A8D4", border: "#EC4899" },
  { key: "Biru", dot: "#93C5FD", border: "#3B82F6" },
  { key: "Sage", dot: "#8EA66B", border: "#4A5A35" },
  { key: "Navy", dot: "#334155", border: "#0F172A" },
  { key: "Lilac", dot: "#C4B5FD", border: "#7C3AED" },
  { key: "Hitam", dot: "#1F2937", border: "#030712" },
] as const

export interface CustomBouquetTrayProps {
  items: CustomDraftItem[]
  wrappingColor: string | null
  cardText: string
  onWrappingColorChange: (color: string) => void
  onCardTextChange: (text: string) => void
  onUpdateQty: (draftId: string, delta: number) => void
  onRemoveItem: (draftId: string) => void
  onClearAll: () => void
  onCommitToOrderDetail: () => void
  onOpenCart: () => void
}

export function CustomBouquetTray({
  items,
  wrappingColor,
  cardText,
  onWrappingColorChange,
  onCardTextChange,
  onUpdateQty,
  onRemoveItem,
  onClearAll,
  onCommitToOrderDetail,
  onOpenCart,
}: CustomBouquetTrayProps) {
  const totalStems = items.reduce(
    (sum, entry) => sum + entry.qty * entry.item.stemsPerPack,
    0
  )
  const flowersSubtotal = items.reduce(
    (sum, entry) => sum + entry.qty * entry.item.sellingPrice,
    0
  )
  const hasItems = items.length > 0
  const meetsMinStems = totalStems >= 2
  const canCommit = hasItems && meetsMinStems && Boolean(wrappingColor)

  return (
    <Card.Root
      id="custom-bouquet-tray"
      scrollMarginTop="88px"
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="panel"
      boxShadow="soft"
      p={{ base: 4, md: 5 }}
      position={{ lg: "sticky" }}
      top={{ lg: "24px" }}
    >
      <Stack gap={4}>
        {/* Header */}
        <Flex align="flex-start" justify="space-between" gap={2} wrap="wrap">
          <Stack gap={1}>
            <Heading as="h3" fontSize="16px" fontWeight="700" color="fg.default">
              Rakitan Custom Sementara
            </Heading>
            {hasItems ? (
              <StatusBadge
                variant={meetsMinStems ? "SAFE" : "WARNING"}
                label={
                  meetsMinStems
                    ? `${totalStems} tangkai siap dirangkai`
                    : `${totalStems} tangkai · min. 2 bunga`
                }
              />
            ) : (
              <Text fontSize="12px" color="fg.muted">
                Penyimpanan sementara sebelum masuk ke keranjang belanja.
              </Text>
            )}
          </Stack>

          {hasItems && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              minH="40px"
              px={3}
              rounded="full"
              color="status.danger.fg"
              onClick={onClearAll}
              _hover={{ bg: "status.danger.bg" }}
            >
              Kosongkan
            </Button>
          )}
        </Flex>

        {/* Staged Flower List */}
        {!hasItems ? (
          <Flex
            direction="column"
            align="center"
            textAlign="center"
            gap={2}
            py={6}
            px={4}
            bg="bg.subtle"
            borderRadius="card"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="border.subtle"
          >
            <Flex
              w="44px"
              h="44px"
              align="center"
              justify="center"
              borderRadius="pill"
              bg="bg.surface"
              color="status.safe.fg"
              borderWidth="1px"
              borderColor="border.subtle"
            >
              <Flower2 size={20} strokeWidth={1.75} aria-hidden="true" />
            </Flex>
            <Text fontSize="13px" fontWeight="600" color="fg.default">
              Belum ada bunga dipilih
            </Text>
            <Text fontSize="12px" color="fg.muted" maxW="30ch">
              Pilih bunga dan warnanya di sebelah kiri (mis. Lily 2 pink, Rose 1 merah).
            </Text>
          </Flex>
        ) : (
          <Stack gap={2.5}>
            {items.map((entry) => {
              const subtotal = entry.item.sellingPrice * entry.qty
              const unitText =
                entry.item.stemsPerPack > 1
                  ? `${entry.qty} pack (${entry.qty * entry.item.stemsPerPack} tangkai)`
                  : `${entry.qty} tangkai`
              return (
                <Flex
                  key={entry.id}
                  align="center"
                  justify="space-between"
                  gap={2.5}
                  wrap="wrap"
                  p={2.5}
                  bg="bg.subtle"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderRadius="16px"
                >
                  <Flex align="center" gap={2.5} minW={0} flex={1}>
                    <Flex
                      boxSize="44px"
                      flexShrink={0}
                      borderRadius="full"
                      overflow="hidden"
                      bg="bg.surface"
                      borderWidth="1px"
                      borderColor="border.subtle"
                      align="center"
                      justify="center"
                    >
                      {entry.item.imageUrl ? (
                        <Image
                          src={entry.item.imageUrl}
                          alt={entry.item.name}
                          w="full"
                          h="full"
                          objectFit="cover"
                        />
                      ) : (
                        <Flower2 size={18} strokeWidth={1.6} color="#4A5A35" aria-hidden="true" />
                      )}
                    </Flex>
                    <Stack gap={0} minW={0}>
                      <Text fontSize="13px" fontWeight="700" color="fg.default" truncate>
                        {entry.item.name}
                      </Text>
                      <Text fontSize="12px" color="fg.muted" truncate>
                        {entry.color} · {unitText}
                      </Text>
                      <Text
                        fontFamily="mono"
                        fontSize="12px"
                        fontWeight="700"
                        color="status.safe.fg"
                        className="tabular-nums"
                      >
                        {formatRupiah(subtotal)}
                      </Text>
                    </Stack>
                  </Flex>

                  <Flex align="center" gap={1} flexShrink={0} ml="auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      minW="40px"
                      minH="40px"
                      p={0}
                      rounded="full"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      aria-label={`Kurangi ${entry.item.name} ${entry.color}`}
                      onClick={() => onUpdateQty(entry.id, -1)}
                    >
                      <Minus size={14} strokeWidth={2} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      minW="40px"
                      minH="40px"
                      p={0}
                      rounded="full"
                      bg="bg.surface"
                      borderColor="border.subtle"
                      aria-label={`Tambah ${entry.item.name} ${entry.color}`}
                      onClick={() => onUpdateQty(entry.id, 1)}
                    >
                      <Plus size={14} strokeWidth={2} aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      minW="40px"
                      minH="40px"
                      p={0}
                      rounded="full"
                      color="status.danger.fg"
                      aria-label={`Hapus ${entry.item.name} ${entry.color}`}
                      onClick={() => onRemoveItem(entry.id)}
                      _hover={{ bg: "status.danger.bg" }}
                    >
                      <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </Flex>
                </Flex>
              )
            })}
          </Stack>
        )}

        <Separator borderColor="border.subtle" />

        {/* Wrapping color chosen AFTER picking flowers */}
        <Stack gap={2} opacity={hasItems ? 1 : 0.6}>
          <Flex align="center" justify="space-between" gap={2}>
            <Text
              fontSize="11px"
              fontWeight="700"
              letterSpacing="0.08em"
              textTransform="uppercase"
              color="fg.muted"
            >
              Pilih Warna Wrapping
            </Text>
            {wrappingColor && (
              <Text fontSize="12px" fontWeight="700" color="status.safe.fg">
                {wrappingColor}
              </Text>
            )}
          </Flex>
          <Flex wrap="wrap" gap={1.5}>
            {WRAPPING_COLORS.map((opt) => {
              const active = wrappingColor === opt.key
              return (
                <Button
                  key={opt.key}
                  type="button"
                  size="sm"
                  minH="40px"
                  px={3}
                  rounded="full"
                  disabled={!hasItems}
                  bg={active ? "status.safe.bg" : "bg.surface"}
                  color="fg.default"
                  borderWidth="1px"
                  borderColor={active ? "brand.focusRing" : "border.subtle"}
                  fontWeight={active ? "700" : "500"}
                  onClick={() => onWrappingColorChange(opt.key)}
                >
                  <Flex align="center" gap={1.5}>
                    <Box
                      w="10px"
                      h="10px"
                      borderRadius="pill"
                      bg={opt.dot}
                      borderWidth="1px"
                      borderColor={opt.border}
                    />
                    <Text as="span" fontSize="12px">
                      {opt.key}
                    </Text>
                  </Flex>
                </Button>
              )
            })}
          </Flex>
          {!hasItems && (
            <Text fontSize="11px" color="fg.muted">
              Pilih bunga dulu untuk mengaktifkan pilihan wrapping.
            </Text>
          )}
        </Stack>

        {hasItems && (
          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600" color="fg.muted">
              Kartu ucapan gratis (opsional)
            </Field.Label>
            <Input
              type="text"
              maxLength={80}
              placeholder="Contoh: Selamat sidang ya!"
              value={cardText}
              onChange={(e) => onCardTextChange(e.target.value)}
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
        )}

        {/* Estimate Breakdown */}
        {hasItems && (
          <Stack gap={1.5} p={3.5} bg="status.safe.bg" borderRadius="14px" borderWidth="1px" borderColor="border.subtle">
            <Flex justify="space-between" fontSize="12px" color="fg.muted">
              <Text>Subtotal bunga</Text>
              <Text fontWeight="700" color="fg.default" className="tabular-nums">
                {formatRupiah(flowersSubtotal)}
              </Text>
            </Flex>
            <Flex justify="space-between" fontSize="12px" color="fg.muted">
              <Text>Jasa &amp; wrapping</Text>
              <Text fontWeight="600" color="fg.default" className="tabular-nums">
                +Rp20.000–Rp30.000
              </Text>
            </Flex>
            <Text fontSize="11px" color="status.safe.fg">
              Estimasi total: {formatRupiah(flowersSubtotal + 20000)}–
              {formatRupiah(flowersSubtotal + 30000)} (diverifikasi penjual).
            </Text>
          </Stack>
        )}

        {/* Primary Commit-to-Form Action (does NOT submit order!) */}
        <Stack gap={2}>
          <Button
            type="button"
            w="full"
            minH="48px"
            rounded="full"
            bg="brand.solid"
            color="white"
            fontWeight="700"
            disabled={!canCommit}
            onClick={onCommitToOrderDetail}
            _hover={{ opacity: 0.94 }}
            _focusVisible={{
              outline: "2px solid",
              outlineColor: "brand.focusRing",
              outlineOffset: "2px",
            }}
          >
            <Flex align="center" gap={2}>
              <Send size={15} strokeWidth={2} aria-hidden="true" />
              <Text as="span" fontSize="13px">
                Masukkan ke Keranjang
              </Text>
            </Flex>
          </Button>

          {hasItems && !meetsMinStems && (
            <Text fontSize="11px" color="status.warn.fg" textAlign="center">
              Minimal 2 tangkai/bunga untuk satu buket custom.
            </Text>
          )}
          {hasItems && meetsMinStems && !wrappingColor && (
            <Text fontSize="11px" color="status.warn.fg" textAlign="center">
              Pilih warna wrapping terlebih dahulu.
            </Text>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            minH="40px"
            rounded="full"
            color="status.safe.fg"
            onClick={onOpenCart}
            _hover={{ bg: "status.safe.bg" }}
          >
            <Flex align="center" gap={1.5}>
              <ArrowDownRight size={14} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="12px" fontWeight="600">
                Lihat Keranjang
              </Text>
            </Flex>
          </Button>
        </Stack>
      </Stack>
    </Card.Root>
  )
}
