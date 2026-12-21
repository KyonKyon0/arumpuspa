import {
  Box,
  Button,
  Card,
  Container,
  Flex,
  Heading,
  Image,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { AlertCircle, ArrowLeft, RefreshCw, Store } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"
import { Link as RouterLink, useParams } from "react-router-dom"
import { usePublicStore } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"
import { CatalogHintCards } from "./CatalogHintCards"
import { OrderReceiptConfirmation } from "./OrderReceiptConfirmation"
import { PublicOrderForm } from "./PublicOrderForm"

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

  const isNotFound = isError && error?.status === 404

  return (
    <Box
      minH="100dvh"
      bg="bg.canvas"
      color="fg.default"
      py={{ base: 6, md: 10 }}
      pb={{ base: "calc(32px + env(safe-area-inset-bottom))", md: 12 }}
    >
      <Container maxW="560px" px={{ base: 4, md: 6 }}>
        <MotionBox
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        >
          <Stack gap={5}>
            {/* Brand bar */}
            <Flex align="center" justify="space-between" gap={3}>
              <Flex align="center" gap={2.5}>
                <Image src="/favicon.svg" alt="Arumpuspa" boxSize="34px" borderRadius="10px" />
                <Text fontFamily="display" fontSize="18px" fontWeight="600" color="fg.default">
                  Arumpuspa
                </Text>
              </Flex>
              <Text fontSize="12px" color="fg.muted">
                Form Pesanan Online
              </Text>
            </Flex>

            {isLoading && (
              <Stack gap={4}>
                <Skeleton h="120px" borderRadius="panel" />
                <Skeleton h="160px" borderRadius="card" />
                <Skeleton h="320px" borderRadius="panel" />
              </Stack>
            )}

            {isNotFound && (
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
                      tidak terdaftar. Pastikan Anda menyalin alamat langsung dari bio Instagram
                      atau kontak resmi penjual.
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
            )}

            {isError && !isNotFound && (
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

            {data && !isLoading && !isError && (
              <Stack gap={5}>
                <Card.Root
                  bg="status.safe.bg"
                  borderWidth="1px"
                  borderColor="border.subtle"
                  borderRadius="panel"
                  p={{ base: 5, md: 6 }}
                >
                  <Stack gap={1.5}>
                    <Heading
                      as="h1"
                      fontFamily="display"
                      fontSize={{ base: "26px", md: "30px" }}
                      fontWeight="600"
                      lineHeight="1.2"
                      color="fg.default"
                    >
                      {data.store.name}
                    </Heading>
                    <Text fontSize="14px" color="fg.muted" lineHeight="1.55">
                      Pesan buket paket jadi atau custom sesuai budget langsung di sini tanpa
                      perlu menyalin format chat.
                    </Text>
                  </Stack>
                </Card.Root>

                {receiptState ? (
                  <OrderReceiptConfirmation
                    storeName={data.store.name}
                    receipt={receiptState.receipt}
                    customerName={receiptState.customerName}
                    pickupDatetime={receiptState.pickupDatetime}
                    onCreateAnother={handleResetReceipt}
                  />
                ) : (
                  <>
                    <CatalogHintCards
                      items={data.catalogSummary}
                      onPickSnippet={handlePickSnippet}
                    />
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
                  </>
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
