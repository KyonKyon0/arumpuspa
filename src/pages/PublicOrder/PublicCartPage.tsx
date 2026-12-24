import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Separator,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { ArrowLeft, ArrowRight, ChevronRight, ShoppingBag, Trash2 } from "lucide-react"
import { motion } from "motion/react"
import { useMemo, useState } from "react"
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom"
import { usePublicStore } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"
import { formatRupiah } from "../../utils/format"
import { CartCheckoutForm } from "./CartCheckoutForm"
import { CartItemRow, SelectionToggle } from "./CartItemRow"
import { OrderReceiptConfirmation } from "./OrderReceiptConfirmation"
import { PublicFloatingNavbar } from "./PublicFloatingNavbar"
import { PublicFooter } from "./PublicFooter"
import { useCart } from "./cartContext"

const MotionBox = motion.create(Box)

interface ReceiptState {
  receipt: PublicOrderResponse
  customerName: string
  pickupDatetime: string
}

export function PublicCartPage() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const navigate = useNavigate()
  const defaultSlug = (import.meta.env.VITE_DEFAULT_STORE_SLUG ?? "arumpuspa-demo").trim()
  const safeSlug = (storeSlug ?? defaultSlug).trim()
  const { data } = usePublicStore(safeSlug)

  const catalogPath = storeSlug ? `/order/${safeSlug}` : "/"
  const cartPath = storeSlug ? `/order/${safeSlug}/keranjang` : "/keranjang"
  const storeName = data?.store.name ?? "Arumpuspa"

  const {
    items,
    customDraft,
    cartCount,
    updateItemQty,
    toggleItemSelected,
    toggleSelectAll,
    removeItem,
    clearCart,
    removeOrderedSelectedItems,
  } = useCart()

  const [mode, setMode] = useState<"cart" | "checkout">("cart")
  const [receiptState, setReceiptState] = useState<ReceiptState | null>(null)

  const selectedItems = useMemo(() => items.filter((entry) => entry.selected), [items])
  const allSelected = items.length > 0 && selectedItems.length === items.length
  const subtotal = selectedItems.reduce((sum, entry) => sum + entry.unitPrice * entry.qty, 0)
  const customFeeMin = selectedItems.reduce(
    (sum, entry) => sum + (entry.serviceFeeMin ?? 0) * entry.qty,
    0
  )
  const customFeeMax = selectedItems.reduce(
    (sum, entry) => sum + (entry.serviceFeeMax ?? 0) * entry.qty,
    0
  )
  const hasCustomSelected = customFeeMin > 0
  const showMobileCheckoutBar = mode === "cart" && items.length > 0 && !receiptState

  return (
    <Box
      minH="100dvh"
      display="flex"
      flexDirection="column"
      bg="bg.canvas"
      color="fg.default"
      pb={{
        base: showMobileCheckoutBar ? "calc(86px + env(safe-area-inset-bottom))" : 0,
        lg: 0,
      }}
    >
      <PublicFloatingNavbar
        storeName={storeName}
        catalogPath={catalogPath}
        cartPath={cartPath}
        activeTab="cart"
        cartCount={cartCount}
        hasStagedCustom={customDraft.length > 0}
        mode="always"
      />

      <Container
        maxW="1320px"
        px={{ base: 3.5, md: 6, lg: 8 }}
        pt={{ base: "80px", md: "102px" }}
        flex={1}
        w="full"
      >
        <MotionBox
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
        >
          <Stack gap={6}>
            {/* Breadcrumb */}
            <Flex align="center" gap={2} fontSize="12px" color="fg.muted">
              <Text asChild _hover={{ color: "fg.default" }} textDecoration="none">
                <RouterLink to={catalogPath}>Katalog</RouterLink>
              </Text>
              <ChevronRight size={13} strokeWidth={1.75} aria-hidden="true" />
              <Text color="fg.default" fontWeight="600">
                Keranjang
              </Text>
            </Flex>

            {/* Title row inspired by Fiorisce Cart */}
            <Flex align="center" gap={3.5}>
              <Flex
                boxSize="48px"
                borderRadius="full"
                bg="status.danger.bg"
                color="status.danger.fg"
                align="center"
                justify="center"
                flexShrink={0}
              >
                <ShoppingBag size={22} strokeWidth={1.75} aria-hidden="true" />
              </Flex>
              <Stack gap={0}>
                <Heading
                  as="h1"
                  fontFamily="display"
                  fontSize={{ base: "26px", md: "32px" }}
                  fontWeight="600"
                  lineHeight="1.15"
                >
                  Keranjang Anda
                </Heading>
                <Text fontSize="13px" color="fg.muted" className="tabular-nums">
                  {cartCount} item tersimpan
                </Text>
              </Stack>
            </Flex>

            {receiptState ? (
              <Box maxW="720px" w="full">
                <OrderReceiptConfirmation
                  storeName={storeName}
                  receipt={receiptState.receipt}
                  customerName={receiptState.customerName}
                  pickupDatetime={receiptState.pickupDatetime}
                  onCreateAnother={() => {
                    setReceiptState(null)
                    setMode("cart")
                    navigate(catalogPath)
                  }}
                />
              </Box>
            ) : items.length === 0 ? (
              <Card.Root
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
                borderRadius="24px"
                boxShadow="soft"
                p={{ base: 8, md: 12 }}
              >
                <Stack align="center" textAlign="center" gap={4}>
                  <Flex
                    boxSize="60px"
                    borderRadius="full"
                    bg="status.safe.bg"
                    color="status.safe.fg"
                    align="center"
                    justify="center"
                  >
                    <ShoppingBag size={26} strokeWidth={1.6} aria-hidden="true" />
                  </Flex>
                  <Stack gap={1}>
                    <Heading as="h2" fontFamily="display" fontSize="22px" fontWeight="600">
                      Keranjang masih kosong
                    </Heading>
                    <Text fontSize="14px" color="fg.muted" maxW="42ch">
                      Pilih buket paket jadi atau rakit bunga custom favorit Anda di halaman
                      katalog.
                    </Text>
                  </Stack>
                  <Button
                    asChild
                    minH="48px"
                    px={6}
                    rounded="full"
                    bg="brand.solid"
                    color="white"
                    fontWeight="700"
                  >
                    <RouterLink to={catalogPath}>Kembali ke Katalog</RouterLink>
                  </Button>
                </Stack>
              </Card.Root>
            ) : mode === "checkout" ? (
              <Box maxW="820px" w="full">
                <CartCheckoutForm
                  storeSlug={safeSlug}
                  selectedItems={selectedItems}
                  onBack={() => setMode("cart")}
                  onSuccess={(receipt, summary) => {
                    removeOrderedSelectedItems()
                    setReceiptState({
                      receipt,
                      customerName: summary.customerName,
                      pickupDatetime: summary.pickupDatetime,
                    })
                  }}
                />
              </Box>
            ) : (
              <SimpleGrid columns={{ base: 1, lg: 12 }} gap={{ base: 6, lg: 8 }} alignItems="start">
                {/* Left Item List */}
                <Stack gridColumn={{ lg: "span 8" }} gap={4} minW={0}>
                  <Card.Root
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    borderRadius="24px"
                    boxShadow="soft"
                    px={{ base: 4, md: 6 }}
                    py={2}
                  >
                    <Flex
                      align="center"
                      gap={3}
                      py={3.5}
                      borderBottomWidth="1px"
                      borderColor="border.subtle"
                    >
                      <SelectionToggle
                        checked={allSelected}
                        label="Pilih semua item"
                        onToggle={() => toggleSelectAll(!allSelected)}
                      />
                      <Text fontSize="13px" fontWeight="600" color="fg.default">
                        Pilih Semua Item
                      </Text>
                    </Flex>

                    <Stack gap={0} separator={<Separator borderColor="border.subtle" />}>
                      {items.map((entry) => (
                        <CartItemRow
                          key={entry.id}
                          entry={entry}
                          onToggle={() => toggleItemSelected(entry.id)}
                          onUpdateQty={(delta) => updateItemQty(entry.id, delta)}
                          onRemove={() => removeItem(entry.id)}
                        />
                      ))}
                    </Stack>
                  </Card.Root>

                  <Box>
                    <Button
                      asChild
                      variant="ghost"
                      minH="44px"
                      px={3}
                      rounded="full"
                      color="fg.default"
                    >
                      <RouterLink to={catalogPath}>
                        <Flex align="center" gap={2}>
                          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                          <Text as="span" fontSize="13px" fontWeight="600">
                            Lanjut Pilih Buket
                          </Text>
                        </Flex>
                      </RouterLink>
                    </Button>
                  </Box>
                </Stack>

                {/* Right Sticky Order Summary */}
                <Box gridColumn={{ lg: "span 4" }} position={{ lg: "sticky" }} top={{ lg: "96px" }}>
                  <Card.Root
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    borderRadius="24px"
                    boxShadow="soft"
                    p={{ base: 5, md: 6 }}
                  >
                    <Stack gap={4}>
                      <Heading as="h2" fontFamily="display" fontSize="20px" fontWeight="600">
                        Ringkasan Pesanan
                      </Heading>

                      <Stack gap={2} fontSize="14px">
                        <Flex justify="space-between" gap={3}>
                          <Text color="fg.muted">
                            Subtotal ({selectedItems.length} item)
                          </Text>
                          <Text fontFamily="mono" fontWeight="600" className="tabular-nums">
                            {formatRupiah(subtotal)}
                          </Text>
                        </Flex>

                        {hasCustomSelected && (
                          <Flex justify="space-between" gap={3} fontSize="13px">
                            <Text color="fg.muted">Jasa &amp; wrapping custom</Text>
                            <Text fontFamily="mono" color="status.safe.fg" className="tabular-nums">
                              +{formatRupiah(customFeeMin)}–{formatRupiah(customFeeMax)}
                            </Text>
                          </Flex>
                        )}
                      </Stack>

                      <Separator borderColor="border.subtle" />

                      <Flex justify="space-between" align="baseline" gap={3}>
                        <Text fontSize="16px" fontWeight="700" color="fg.default">
                          {hasCustomSelected ? "Estimasi Total" : "Total"}
                        </Text>
                        <Text
                          fontFamily="mono"
                          fontSize="19px"
                          fontWeight="700"
                          color="fg.default"
                          className="tabular-nums"
                          textAlign="right"
                        >
                          {hasCustomSelected
                            ? `${formatRupiah(subtotal + customFeeMin)}–${formatRupiah(subtotal + customFeeMax)}`
                            : formatRupiah(subtotal)}
                        </Text>
                      </Flex>

                      <Button
                        type="button"
                        w="full"
                        minH="48px"
                        rounded="full"
                        bg="brand.solid"
                        color="white"
                        fontWeight="700"
                        disabled={selectedItems.length === 0}
                        onClick={() => setMode("checkout")}
                        _hover={{ opacity: 0.94 }}
                      >
                        Lanjut ke Checkout
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        minH="44px"
                        rounded="full"
                        color="fg.muted"
                        onClick={clearCart}
                        _hover={{ bg: "status.danger.bg", color: "status.danger.fg" }}
                      >
                        <Flex align="center" gap={2}>
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          <Text as="span" fontSize="13px" fontWeight="600">
                            Kosongkan Keranjang
                          </Text>
                        </Flex>
                      </Button>

                      <Text fontSize="11px" color="fg.muted" textAlign="center" lineHeight="1.5">
                        Harga akhir, stok bahan, dan jadwal ambil akan diverifikasi penjual sebelum
                        nota dikirim.
                      </Text>
                    </Stack>
                  </Card.Root>
                </Box>
              </SimpleGrid>
            )}
          </Stack>
        </MotionBox>
      </Container>

      <PublicFooter catalogPath={catalogPath} />

      {/* Sticky mobile/tablet frosted checkout bar at thumb reach */}
      {showMobileCheckoutBar && (
        <Box
          display={{ base: "block", lg: "none" }}
          position="fixed"
          bottom={0}
          left={0}
          right={0}
          zIndex={35}
          px={3.5}
          pt={2.5}
          pb="max(12px, env(safe-area-inset-bottom))"
          className="glass-navbar-float"
          borderRadius="22px 22px 0 0"
          borderBottomWidth={0}
        >
          <Flex align="center" justify="space-between" gap={3} maxW="640px" mx="auto">
            <Stack gap={0} minW={0}>
              <Text fontSize="11px" color="fg.muted" fontWeight="600">
                {hasCustomSelected
                  ? `Estimasi (${selectedItems.length} item)`
                  : `Total (${selectedItems.length} item)`}
              </Text>
              <Text
                fontFamily="mono"
                fontSize={{ base: "15px", sm: "17px" }}
                fontWeight="700"
                color="fg.default"
                className="tabular-nums"
                truncate
              >
                {hasCustomSelected
                  ? `${formatRupiah(subtotal + customFeeMin)}–${formatRupiah(subtotal + customFeeMax)}`
                  : formatRupiah(subtotal)}
              </Text>
            </Stack>

            <Button
              type="button"
              minH="46px"
              px={5}
              rounded="full"
              variant="plain"
              className="btn-botanical-cta"
              flexShrink={0}
              disabled={selectedItems.length === 0}
              onClick={() => setMode("checkout")}
            >
              <Flex align="center" gap={1.5}>
                <Text as="span" fontSize="13px" fontWeight="700">
                  Checkout
                </Text>
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </Flex>
            </Button>
          </Flex>
        </Box>
      )}
    </Box>
  )
}
