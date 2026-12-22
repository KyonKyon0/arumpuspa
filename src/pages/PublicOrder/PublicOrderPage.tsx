import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Image,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertCircle, ArrowLeft, RefreshCw, Store } from "lucide-react"
import { motion } from "motion/react"
import { useMemo, useState } from "react"
import { Link as RouterLink, useParams } from "react-router-dom"
import { usePublicStore } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"
import { CatalogHintCards } from "./CatalogHintCards"
import { OrderReceiptConfirmation } from "./OrderReceiptConfirmation"
import { PublicOrderForm } from "./PublicOrderForm"
import { PublicOrderHero } from "./PublicOrderHero"

const MotionBox = motion.create(Box)

interface ReceiptState {
  receipt: PublicOrderResponse
  customerName: string
  pickupDatetime: string
}

export function PublicOrderPage() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const defaultSlug = (import.meta.env.VITE_DEFAULT_STORE_SLUG ?? "arumpuspa-demo").trim()
  const safeSlug = (storeSlug ?? defaultSlug).trim()
  const { data, isLoading, isError, error, refetch } = usePublicStore(safeSlug)

  const [rawMessage, setRawMessage] = useState("")
  const [receiptState, setReceiptState] = useState<ReceiptState | null>(null)

  const startingPriceLabel = useMemo(() => {
    const items = data?.catalogSummary ?? []
    const pkgPrices = items
      .filter((item) => item.itemType === "PACKAGE")
      .map((item) => item.sellingPrice)
    const fallbackPrices = items.map((item) => item.sellingPrice)
    const pool = pkgPrices.length > 0 ? pkgPrices : fallbackPrices
    if (pool.length === 0) return "Rp50.000"
    return `Rp${Math.min(...pool).toLocaleString("id-ID")}`
  }, [data])

  const handlePickSnippet = (snippet: string) => {
    setRawMessage((current) => {
      const trimmed = current.trim()
      if (!trimmed) return `Halo kak, saya mau pesan: ${snippet}`
      if (trimmed.includes(snippet)) return current
      return `${trimmed}\n- ${snippet}`
    })
  }

  const handleResetReceipt = () => {
    setReceiptState(null)
    setRawMessage("")
  }

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const isNotFound = isError && error?.status === 404

  return (
    <Box
      minH="100dvh"
      bg="bg.canvas"
      color="fg.default"
      py={{ base: 4, md: 6 }}
      pb={{ base: "calc(32px + env(safe-area-inset-bottom))", md: 12 }}
    >
      <Container maxW="1360px" px={{ base: 3, md: 6, lg: 8 }}>
        <MotionBox
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        >
          <Stack gap={{ base: 6, md: 8 }}>
            {isLoading && (
              <Stack gap={5}>
                <Skeleton h={{ base: "480px", md: "580px" }} borderRadius="30px" />
                <SimpleGrid columns={{ base: 1, lg: 12 }} gap={6}>
                  <Skeleton gridColumn={{ lg: "span 5" }} h="280px" borderRadius="card" />
                  <Skeleton gridColumn={{ lg: "span 7" }} h="360px" borderRadius="panel" />
                </SimpleGrid>
              </Stack>
            )}

            {(isNotFound || (isError && !isNotFound)) && (
              <Stack gap={5} maxW="640px" mx="auto" py={10} w="full">
                <Flex align="center" gap={2.5}>
                  <Image src="/favicon.svg" alt="Arumpuspa" boxSize="34px" borderRadius="10px" />
                  <Text fontFamily="display" fontSize="18px" fontWeight="600" color="fg.default">
                    Arumpuspa
                  </Text>
                </Flex>

                {isNotFound ? (
                  <Card.Root
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                    borderRadius="panel"
                    boxShadow="soft"
                    p={{ base: 6, md: 8 }}
                  >
                    <Stack gap={4} align="flex-start">
                      <Flex
                        w="48px"
                        h="48px"
                        align="center"
                        justify="center"
                        borderRadius="pill"
                        bg="status.danger.bg"
                        color="status.danger.fg"
                      >
                        <Store size={22} strokeWidth={1.75} aria-hidden="true" />
                      </Flex>
                      <Stack gap={1.5}>
                        <Heading as="h1" fontFamily="display" fontSize="24px" fontWeight="600">
                          Toko tidak ditemukan
                        </Heading>
                        <Text fontSize="14px" color="fg.muted" lineHeight="1.6">
                          Tautan{" "}
                          <Text as="span" fontFamily="mono" color="fg.default">
                            /order/{safeSlug}
                          </Text>{" "}
                          tidak terdaftar. Pastikan Anda menyalin alamat langsung dari bio
                          Instagram atau kontak resmi penjual.
                        </Text>
                      </Stack>
                      <Button
                        asChild
                        variant="outline"
                        minH="44px"
                        px={5}
                        rounded="full"
                        borderColor="border.subtle"
                        color="fg.default"
                      >
                        <RouterLink to="/admin/login">
                          <Flex align="center" gap={2}>
                            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
                            <Text as="span" fontSize="14px" fontWeight="600">
                              Masuk Admin Penjual
                            </Text>
                          </Flex>
                        </RouterLink>
                      </Button>
                    </Stack>
                  </Card.Root>
                ) : (
                  <Card.Root
                    bg="status.danger.bg"
                    borderWidth="1px"
                    borderColor="status.danger.border"
                    borderRadius="panel"
                    p={6}
                  >
                    <Stack gap={3}>
                      <Flex align="center" gap={2} color="status.danger.fg">
                        <AlertCircle size={20} strokeWidth={1.75} aria-hidden="true" />
                        <Heading as="h1" fontSize="17px" fontWeight="700">
                          Gagal memuat data toko
                        </Heading>
                      </Flex>
                      <Text fontSize="13px" color="status.danger.fg">
                        {error?.message ?? "Periksa koneksi internet Anda lalu coba lagi."}
                      </Text>
                      <Box>
                        <Button
                          type="button"
                          minH="44px"
                          px={5}
                          rounded="full"
                          bg="brand.solid"
                          color="white"
                          onClick={() => void refetch()}
                        >
                          <Flex align="center" gap={2}>
                            <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                            <Text as="span" fontSize="13px" fontWeight="600">
                              Coba Lagi
                            </Text>
                          </Flex>
                        </Button>
                      </Box>
                    </Stack>
                  </Card.Root>
                )}
              </Stack>
            )}

            {data && !isLoading && !isError && (
              <Stack gap={{ base: 6, md: 8 }}>
                <PublicOrderHero
                  storeName={data.store.name}
                  startingPriceLabel={startingPriceLabel}
                  itemCount={data.catalogSummary.length}
                  onScrollToCatalog={() => scrollToSection("katalog")}
                  onScrollToForm={() => scrollToSection("form-pesanan")}
                />

                {receiptState ? (
                  <Box maxW="760px" w="full" mx="auto" id="form-pesanan">
                    <OrderReceiptConfirmation
                      storeName={data.store.name}
                      receipt={receiptState.receipt}
                      customerName={receiptState.customerName}
                      pickupDatetime={receiptState.pickupDatetime}
                      onCreateAnother={handleResetReceipt}
                    />
                  </Box>
                ) : (
                  <SimpleGrid
                    columns={{ base: 1, lg: 12 }}
                    gap={{ base: 6, lg: 8 }}
                    alignItems="start"
                  >
                    <Box
                      id="katalog"
                      gridColumn={{ lg: "span 5" }}
                      position={{ lg: "sticky" }}
                      top={{ lg: 6 }}
                      scrollMarginTop="24px"
                    >
                      <CatalogHintCards
                        items={data.catalogSummary}
                        onPickSnippet={handlePickSnippet}
                      />
                    </Box>

                    <Box id="form-pesanan" gridColumn={{ lg: "span 7" }} scrollMarginTop="24px">
                      <PublicOrderForm
                        storeSlug={data.store.slug}
                        rawMessage={rawMessage}
                        onRawMessageChange={setRawMessage}
                        onSuccess={(receipt, summary) =>
                          setReceiptState({
                            receipt,
                            customerName: summary.customerName,
                            pickupDatetime: summary.pickupDatetime,
                          })
                        }
                      />
                    </Box>
                  </SimpleGrid>
                )}
              </Stack>
            )}

            <Flex align="center" justify="center" gap={2} pt={2} wrap="wrap">
              <Text fontSize="12px" color="fg.muted">
                Dikelola dengan Arumpuspa
              </Text>
              <Text fontSize="12px" color="fg.muted" aria-hidden="true">
                ·
              </Text>
              <Text
                asChild
                fontSize="12px"
                fontWeight="600"
                color="status.safe.fg"
                textDecoration="underline"
              >
                <RouterLink to="/admin/login">Masuk Penjual</RouterLink>
              </Text>
            </Flex>
          </Stack>
        </MotionBox>
      </Container>
    </Box>
  )
}
