import { Box, Button, Card, Flex, Heading, Separator, Stack, Text } from "@chakra-ui/react"
import { CheckCircle2, Copy, PlusCircle } from "lucide-react"
import { motion } from "motion/react"
import type { PublicOrderResponse } from "../../api/types"
import { StatusBadge } from "../../components/ui/StatusBadge"
import { toaster } from "../../components/ui/Toaster"

const MotionCard = motion.create(Card.Root)

function formatPickupDate(isoString: string): string {
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}

export interface OrderReceiptConfirmationProps {
  storeName: string
  receipt: PublicOrderResponse
  customerName: string
  pickupDatetime: string
  onCreateAnother: () => void
}

export function OrderReceiptConfirmation({
  storeName,
  receipt,
  customerName,
  pickupDatetime,
  onCreateAnother,
}: OrderReceiptConfirmationProps) {
  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(receipt.orderCode)
      toaster.create({
        title: "Nomor referensi disalin",
        description: receipt.orderCode,
        type: "success",
      })
    } catch {
      toaster.create({
        title: "Salin nomor secara manual",
        description: receipt.orderCode,
        type: "info",
      })
    }
  }

  return (
    <MotionCard
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="panel"
      boxShadow="soft"
      p={{ base: 6, md: 7 }}
    >
      <Stack gap={5}>
        <Flex align="center" gap={3}>
          <Flex
            w="48px"
            h="48px"
            flexShrink={0}
            align="center"
            justify="center"
            borderRadius="pill"
            bg="status.safe.bg"
            color="status.safe.fg"
          >
            <CheckCircle2 size={24} strokeWidth={1.75} aria-hidden="true" />
          </Flex>
          <Stack gap={1}>
            <Heading as="h2" fontFamily="display" fontSize="22px" fontWeight="600">
              Permintaan diterima
            </Heading>
            <StatusBadge variant="PENDING_APPROVAL" label="Sedang ditinjau penjual" />
          </Stack>
        </Flex>

        <Box
          bg="bg.subtle"
          borderWidth="1px"
          borderColor="border.subtle"
          borderRadius="card"
          p={4}
        >
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Stack gap={0.5}>
              <Text fontSize="12px" color="fg.muted">
                Nomor Referensi Pesanan
              </Text>
              <Text
                fontFamily="mono"
                fontSize="18px"
                fontWeight="700"
                color="fg.default"
                className="tabular-nums"
              >
                {receipt.orderCode}
              </Text>
            </Stack>
            <Button
              type="button"
              variant="outline"
              size="sm"
              minH="44px"
              px={4}
              rounded="full"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.default"
              onClick={handleCopyCode}
            >
              <Flex align="center" gap={1.5}>
                <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="13px" fontWeight="600">
                  Salin Kode
                </Text>
              </Flex>
            </Button>
          </Flex>
        </Box>

        <Stack gap={2.5} fontSize="14px">
          <Flex justify="space-between" gap={4}>
            <Text color="fg.muted">Toko</Text>
            <Text fontWeight="600" color="fg.default" textAlign="right">
              {storeName}
            </Text>
          </Flex>
          <Flex justify="space-between" gap={4}>
            <Text color="fg.muted">Pemesan</Text>
            <Text fontWeight="600" color="fg.default" textAlign="right">
              {customerName}
            </Text>
          </Flex>
          <Flex justify="space-between" gap={4}>
            <Text color="fg.muted">Jadwal Ambil</Text>
            <Text fontWeight="600" color="fg.default" textAlign="right" className="tabular-nums">
              {formatPickupDate(pickupDatetime)}
            </Text>
          </Flex>
        </Stack>

        <Separator borderColor="border.subtle" />

        <Text fontSize="13px" color="fg.muted" lineHeight="1.6">
          Simpan nomor referensi ini. Penjual akan mengecek sisa bahan dan waktu pengerjaan
          sebelum mengonfirmasi harga akhir serta mengirim nota ke email Anda (jika diisi).
        </Text>

        <Button
          type="button"
          variant="outline"
          w="full"
          minH="46px"
          rounded="full"
          borderColor="brand.solid"
          color="fg.default"
          fontWeight="600"
          onClick={onCreateAnother}
          _hover={{ bg: "bg.subtle" }}
        >
          <Flex align="center" gap={2}>
            <PlusCircle size={16} strokeWidth={1.75} aria-hidden="true" />
            <Text as="span">Buat Permintaan Lain</Text>
          </Flex>
        </Button>
      </Stack>
    </MotionCard>
  )
}
