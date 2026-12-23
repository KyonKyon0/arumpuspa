import {
  Alert,
  Box,
  Button,
  Flex,
  Heading,
  Image,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { CheckCircle2, Clock, QrCode, ShieldCheck } from "lucide-react"
import { formatDateTimeID } from "../../utils/format"

export interface PaymentQrSectionProps {
  orderCode: string
  isConfirmedOrder: boolean
  isPaid: boolean
  confirmedAt: string | null
  qrDataUrl: string | null
  isConfirming: boolean
  onConfirmPayment: () => void
}

export function PaymentQrSection({
  orderCode,
  isConfirmedOrder,
  isPaid,
  confirmedAt,
  qrDataUrl,
  isConfirming,
  onConfirmPayment,
}: PaymentQrSectionProps) {
  if (!isConfirmedOrder) {
    return (
      <Alert.Root
        status="warning"
        bg="status.warn.bg"
        color="status.warn.fg"
        borderWidth="1px"
        borderColor="status.warn.border"
        borderRadius="16px"
      >
        <Clock size={18} strokeWidth={1.75} aria-hidden="true" />
        <Alert.Content>
          <Alert.Title fontSize="13px" fontWeight="700">
            Menunggu persetujuan penjual
          </Alert.Title>
          <Alert.Description fontSize="12px">
            Pembayaran hanya dibuka setelah penjual mengecek stok bahan dan menyetujui
            pesanan Anda.
          </Alert.Description>
        </Alert.Content>
      </Alert.Root>
    )
  }

  if (isPaid) {
    return (
      <Stack
        align="center"
        textAlign="center"
        gap={3.5}
        p={{ base: 5, md: 6 }}
        borderRadius="20px"
        bg="status.safe.bg"
        borderWidth="1px"
        borderColor="garden.sage"
      >
        <Flex
          boxSize="56px"
          rounded="full"
          bg="bg.surface"
          color="status.safe.fg"
          align="center"
          justify="center"
          boxShadow="soft"
        >
          <CheckCircle2 size={30} strokeWidth={2} aria-hidden="true" />
        </Flex>
        <Stack gap={1}>
          <Heading
            as="h2"
            fontFamily="display"
            fontSize="22px"
            fontWeight="600"
            color="status.safe.fg"
          >
            Pembayaran Lunas (Simulasi)
          </Heading>
          <Text fontSize="13px" color="fg.default" maxW="38ch" lineHeight="1.55">
            Terima kasih! Pesanan{" "}
            <Text as="span" fontFamily="mono" fontWeight="700">
              {orderCode}
            </Text>{" "}
            telah tercatat <strong>Lunas</strong> pada pembukuan penjual dan siap dirangkai
            sesuai jadwal pengambilan.
          </Text>
          {confirmedAt && (
            <Text fontSize="11px" color="fg.muted" className="tabular-nums" pt={1}>
              Dikonfirmasi pada {formatDateTimeID(confirmedAt)}
            </Text>
          )}
        </Stack>
      </Stack>
    )
  }

  return (
    <Stack gap={4} align="center">
      <Stack
        align="center"
        gap={2.5}
        p={5}
        w="full"
        borderRadius="20px"
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        boxShadow="soft"
      >
        <Flex align="center" gap={1.5} color="status.safe.fg">
          <QrCode size={16} strokeWidth={1.75} aria-hidden="true" />
          <Text
            fontSize="12px"
            fontWeight="700"
            letterSpacing="0.04em"
            textTransform="uppercase"
          >
            QR Simulasi Pembayaran
          </Text>
        </Flex>

        {qrDataUrl ? (
          <Box
            p={2.5}
            borderRadius="16px"
            bg="white"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <Image
              src={qrDataUrl}
              alt={`QR Simulasi Pembayaran ${orderCode}`}
              boxSize={{ base: "196px", sm: "216px" }}
            />
          </Box>
        ) : (
          <Skeleton boxSize="200px" borderRadius="16px" />
        )}

        <Text fontSize="12px" color="fg.muted" textAlign="center" maxW="34ch">
          Pindai QR di atas untuk membuka halaman ini di ponsel, atau langsung tekan tombol
          konfirmasi di bawah.
        </Text>
      </Stack>

      <Button
        type="button"
        w="full"
        minH="52px"
        px={6}
        rounded="full"
        variant="plain"
        className="btn-botanical-cta"
        loading={isConfirming}
        disabled={isConfirming}
        loadingText="Mengonfirmasi pembayaran..."
        onClick={onConfirmPayment}
      >
        <Flex align="center" justify="center" gap={2}>
          <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
          <Text as="span" fontSize="14px" fontWeight="700">
            Simulasi Konfirmasi Sudah Bayar
          </Text>
        </Flex>
      </Button>

      <Flex align="flex-start" gap={2} color="fg.muted" px={1}>
        <ShieldCheck
          size={16}
          strokeWidth={1.75}
          color="#4A5A35"
          style={{ flexShrink: 0, marginTop: 2 }}
          aria-hidden="true"
        />
        <Text fontSize="11px" lineHeight="1.5">
          Halaman ini merupakan <strong>Simulasi Pembayaran (Demo)</strong> untuk menguji
          alur verifikasi lunas tanpa pemotongan saldo nyata atau rekening bank asli.
        </Text>
      </Flex>
    </Stack>
  )
}
