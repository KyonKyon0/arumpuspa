import {
  Alert,
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Heading,
  Image,
  Separator,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  RefreshCw,
  Store,
} from "lucide-react"
import { motion } from "motion/react"
import QRCode from "qrcode"
import { useEffect, useState } from "react"
import { Link as RouterLink, useParams, useSearchParams } from "react-router-dom"
import {
  useConfirmSimulatedPayment,
  usePublicPaymentDetail,
} from "../../api/hooks/publicPayment"
import { StatusBadge } from "../../components/ui/StatusBadge"
import { toaster } from "../../components/ui/Toaster"
import { formatDateTimeID, formatRupiah } from "../../utils/format"
import { PaymentQrSection } from "./PaymentQrSection"

const MotionBox = motion.create(Box)

export function PublicPaymentPage() {
  const { orderCode = "" } = useParams<{ orderCode: string }>()
  const [searchParams] = useSearchParams()
  const token = (searchParams.get("token") ?? "").trim()

  const detailQuery = usePublicPaymentDetail(orderCode, token)
  const confirmMutation = useConfirmSimulatedPayment(orderCode)

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null)

  const detail = detailQuery.data
  const paymentUrl = detail?.paymentUrl ?? ""

  useEffect(() => {
    if (!paymentUrl) {
      setQrDataUrl(null)
      return
    }
    let cancelled = false
    QRCode.toDataURL(paymentUrl, {
      width: 240,
      margin: 2,
      color: { dark: "#1E241B", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [paymentUrl])

  const handleConfirmPayment = async () => {
    if (!token || confirmMutation.isPending) return
    try {
      const result = await confirmMutation.mutateAsync({ token })
      setConfirmedAt(result.paidAt)
      toaster.create({
        title: result.alreadyPaid
          ? "Pesanan sudah berstatus Lunas"
          : "Pembayaran simulasi dikonfirmasi",
        description: "Status pesanan di Pembukuan Admin otomatis diperbarui menjadi Lunas.",
        type: "success",
      })
    } catch (error) {
      toaster.create({
        title: "Konfirmasi pembayaran gagal",
        description:
          error instanceof Error ? error.message : "Periksa koneksi lalu coba lagi.",
        type: "error",
      })
    }
  }

  const catalogPath = detail?.storeSlug ? `/order/${detail.storeSlug}` : "/"
  const isPaid = detail?.paymentStatus === "PAID" || Boolean(confirmedAt)
  const isConfirmedOrder =
    detail?.status === "CONFIRMED" ||
    detail?.status === "IN_PRODUCTION" ||
    detail?.status === "COMPLETED"

  return (
    <Box
      minH="100dvh"
      className="dash-wallpaper"
      color="fg.default"
      py={{ base: 5, md: 10 }}
      px={{ base: 3.5, md: 6 }}
      display="flex"
      flexDirection="column"
    >
      <Box className="dash-orb dash-orb-sage" aria-hidden="true" />
      <Box className="dash-orb dash-orb-blush" aria-hidden="true" />
      <Box className="dash-orb dash-orb-cream" aria-hidden="true" />
      <Box className="dash-grain" aria-hidden="true" />

      <Container maxW="560px" px={0} position="relative" zIndex={1} my="auto">
        <MotionBox
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
        >
          <Stack gap={4}>
            {/* Top Brand Row */}
            <Flex align="center" justify="space-between" gap={3}>
              <Flex asChild align="center" gap={2.5} textDecoration="none">
                <RouterLink to={catalogPath}>
                  <Image
                    src="/favicon.svg"
                    alt="Arumpuspa"
                    boxSize="36px"
                    borderRadius="10px"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  />
                  <Stack gap={0}>
                    <Text
                      fontFamily="display"
                      fontSize="18px"
                      fontWeight="600"
                      color="fg.default"
                      lineHeight="1.1"
                    >
                      {detail?.storeName ?? "Arumpuspa"}
                    </Text>
                    <Text fontSize="11px" color="fg.muted" whiteSpace="nowrap">
                      Pembayaran
                    </Text>
                  </Stack>
                </RouterLink>
              </Flex>

              <Badge
                rounded="full"
                px={3}
                py={1}
                bg="status.warn.bg"
                color="status.warn.fg"
                borderWidth="1px"
                borderColor="status.warn.border"
                fontSize="11px"
                fontWeight="700"
                textTransform="none"
              >
                Simulasi Pembayaran (Demo)
              </Badge>
            </Flex>

            {/* Main Frosted Payment Card */}
            <Box
              className="glass-dash-pane"
              borderRadius="26px"
              p={{ base: 5, md: 7 }}
            >
              {!token ? (
                <Stack gap={4} align="center" textAlign="center" py={4}>
                  <Flex
                    boxSize="52px"
                    rounded="full"
                    bg="status.danger.bg"
                    color="status.danger.fg"
                    align="center"
                    justify="center"
                  >
                    <AlertCircle size={24} strokeWidth={1.75} aria-hidden="true" />
                  </Flex>
                  <Stack gap={1}>
                    <Heading as="h1" fontFamily="display" fontSize="22px" fontWeight="600">
                      Tautan pembayaran tidak lengkap
                    </Heading>
                    <Text fontSize="13px" color="fg.muted" maxW="38ch">
                      Token verifikasi tidak ditemukan pada tautan. Buka kembali link pembayaran
                      langsung dari email Nota PDF atau tombol Link Bayar di dashboard.
                    </Text>
                  </Stack>
                  <Button
                    asChild
                    minH="44px"
                    px={5}
                    rounded="full"
                    bg="brand.solid"
                    color="white"
                  >
                    <RouterLink to={catalogPath}>Kembali ke Katalog</RouterLink>
                  </Button>
                </Stack>
              ) : detailQuery.isLoading ? (
                <Stack gap={4}>
                  <Skeleton h="28px" w="60%" borderRadius="10px" />
                  <Skeleton h="84px" borderRadius="16px" />
                  <Skeleton h="220px" w="220px" mx="auto" borderRadius="20px" />
                  <Skeleton h="48px" borderRadius="pill" />
                </Stack>
              ) : detailQuery.isError || !detail ? (
                <Stack gap={4}>
                  <Alert.Root
                    status="error"
                    bg="status.danger.bg"
                    color="status.danger.fg"
                    borderWidth="1px"
                    borderColor="status.danger.border"
                    borderRadius="16px"
                    role="alert"
                  >
                    <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                    <Alert.Content>
                      <Alert.Title fontSize="14px" fontWeight="700">
                        Halaman pembayaran tidak dapat dimuat
                      </Alert.Title>
                      <Alert.Description fontSize="13px">
                        {detailQuery.error?.message ??
                          "Kode pesanan atau token pembayaran tidak valid."}
                      </Alert.Description>
                    </Alert.Content>
                  </Alert.Root>
                  <Flex gap={2.5} wrap="wrap">
                    <Button
                      type="button"
                      minH="44px"
                      px={5}
                      rounded="full"
                      bg="brand.solid"
                      color="white"
                      onClick={() => void detailQuery.refetch()}
                    >
                      <Flex align="center" gap={2}>
                        <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                        <Text as="span" fontSize="13px" fontWeight="600">
                          Coba Lagi
                        </Text>
                      </Flex>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      minH="44px"
                      px={5}
                      rounded="full"
                      borderColor="border.subtle"
                    >
                      <RouterLink to={catalogPath}>Kembali ke Katalog</RouterLink>
                    </Button>
                  </Flex>
                </Stack>
              ) : (
                <Stack gap={5}>
                  {/* Order Code & Payment Status */}
                  <Flex align="flex-start" justify="space-between" gap={3} wrap="wrap">
                    <Stack gap={0.5}>
                      <Text
                        fontFamily="mono"
                        fontSize="12px"
                        fontWeight="700"
                        color="status.safe.fg"
                      >
                        {detail.orderCode}
                      </Text>
                      <Heading
                        as="h1"
                        fontFamily="display"
                        fontSize={{ base: "22px", md: "26px" }}
                        fontWeight="600"
                        lineHeight="1.2"
                      >
                        {detail.customerName}
                      </Heading>
                    </Stack>

                    <StatusBadge
                      variant={isPaid ? "PAID" : detail.paymentStatus}
                      size="md"
                    />
                  </Flex>

                  {/* Amount & Pickup Summary */}
                  <Stack
                    gap={2.5}
                    p={4}
                    borderRadius="18px"
                    bg="bg.subtle"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Flex align="baseline" justify="space-between" gap={3} wrap="wrap">
                      <Text fontSize="13px" fontWeight="600" color="fg.muted">
                        Total Pembayaran
                      </Text>
                      <Text
                        fontFamily="mono"
                        fontSize={{ base: "22px", md: "26px" }}
                        fontWeight="700"
                        color="fg.default"
                        className="tabular-nums"
                      >
                        {formatRupiah(detail.totalPrice)}
                      </Text>
                    </Flex>

                    <Separator borderColor="border.subtle" />

                    <Flex align="center" gap={2} fontSize="12px" color="fg.muted">
                      <CalendarClock size={15} strokeWidth={1.75} aria-hidden="true" />
                      <Text>Jadwal ambil: {formatDateTimeID(detail.pickupDatetime)}</Text>
                    </Flex>
                  </Stack>

                  {/* State-specific Main Content */}
                  <PaymentQrSection
                    orderCode={detail.orderCode}
                    isConfirmedOrder={isConfirmedOrder}
                    isPaid={isPaid}
                    confirmedAt={confirmedAt}
                    qrDataUrl={qrDataUrl}
                    isConfirming={confirmMutation.isPending}
                    onConfirmPayment={() => void handleConfirmPayment()}
                  />

                  <Separator borderColor="border.subtle" />

                  {/* Footer navigation links */}
                  <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      minH="42px"
                      px={3}
                      rounded="full"
                      color="fg.muted"
                    >
                      <RouterLink to={catalogPath}>
                        <Flex align="center" gap={1.5}>
                          <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                          <Text as="span" fontSize="12px" fontWeight="600">
                            Kembali ke Katalog
                          </Text>
                        </Flex>
                      </RouterLink>
                    </Button>

                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      minH="42px"
                      px={3}
                      rounded="full"
                      color="status.safe.fg"
                    >
                      <RouterLink to="/admin/ledger">
                        <Flex align="center" gap={1.5}>
                          <Store size={15} strokeWidth={1.75} aria-hidden="true" />
                          <Text as="span" fontSize="12px" fontWeight="600">
                            Lihat Pembukuan Admin
                          </Text>
                        </Flex>
                      </RouterLink>
                    </Button>
                  </Flex>
                </Stack>
              )}
            </Box>
          </Stack>
        </MotionBox>
      </Container>
    </Box>
  )
}
