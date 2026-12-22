import {
  Alert,
  Box,
  Button,
  Card,
  Field,
  Flex,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { AlertCircle, ArrowRight } from "lucide-react"
import { motion } from "motion/react"
import { useRef, useState, type FormEvent } from "react"
import { ApiClientError } from "../../api/client"
import { useCreatePublicOrder } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"

const MotionButton = motion.create(Button)

function getDefaultPickupLocalValue(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(10, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`
}

function toIsoWithLocalOffset(localValue: string): string {
  const date = new Date(localValue)
  if (Number.isNaN(date.getTime())) {
    return localValue
  }
  const offsetMinutes = -date.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? "+" : "-"
  const abs = Math.abs(offsetMinutes)
  const pad = (n: number) => String(n).padStart(2, "0")
  const tz = `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  return `${localValue}:00${tz}`
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FieldErrors {
  customerName?: string
  customerEmail?: string
  pickupDatetime?: string
  rawMessage?: string
}

export interface PublicOrderFormProps {
  storeSlug: string
  rawMessage: string
  onRawMessageChange: (value: string) => void
  onSuccess: (receipt: PublicOrderResponse, summary: { customerName: string; pickupDatetime: string }) => void
}

export function PublicOrderForm({
  storeSlug,
  rawMessage,
  onRawMessageChange,
  onSuccess,
}: PublicOrderFormProps) {
  const createOrder = useCreatePublicOrder(storeSlug)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerContact, setCustomerContact] = useState("")
  const [pickupDatetime, setPickupDatetime] = useState(getDefaultPickupLocalValue)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validate = (): FieldErrors => {
    const next: FieldErrors = {}
    if (customerName.trim().length < 2) {
      next.customerName = "Nama penerima wajib diisi (minimal 2 karakter)."
    }
    if (customerEmail.trim() && !EMAIL_PATTERN.test(customerEmail.trim())) {
      next.customerEmail = "Format email belum sesuai (contoh: nama@email.com)."
    }
    if (!pickupDatetime || Number.isNaN(new Date(pickupDatetime).getTime())) {
      next.pickupDatetime = "Pilih tanggal dan jam pengambilan yang valid."
    }
    if (rawMessage.trim().length < 5) {
      next.rawMessage = "Tulis detail pesanan minimal 5 karakter."
    }
    return next
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (createOrder.isPending) return

    setSubmitError(null)
    const validation = validate()
    setErrors(validation)

    if (Object.keys(validation).length > 0) {
      window.setTimeout(() => errorSummaryRef.current?.focus(), 0)
      return
    }

    const pickupIso = toIsoWithLocalOffset(pickupDatetime)

    try {
      const receipt = await createOrder.mutateAsync({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || undefined,
        customerContact: customerContact.trim() || undefined,
        pickupDatetime: pickupIso,
        rawMessage: rawMessage.trim(),
      })
      onSuccess(receipt, {
        customerName: customerName.trim(),
        pickupDatetime: pickupIso,
      })
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 429) {
        setSubmitError("Permintaan terlalu sering. Tunggu beberapa saat lalu kirim ulang.")
      } else {
        setSubmitError(
          error instanceof Error
            ? error.message
            : "Permintaan belum terkirim. Periksa koneksi Anda lalu coba lagi."
        )
      }
      window.setTimeout(() => errorSummaryRef.current?.focus(), 0)
    }
  }

  const fieldErrorCount = Object.keys(errors).length

  return (
    <Card.Root
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="panel"
      boxShadow="soft"
      p={{ base: 5, md: 6 }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap={4}>
          <Stack gap={0.5}>
            <Text as="h2" fontSize="18px" fontWeight="700" color="fg.default">
              Kirim Permintaan Pesanan
            </Text>
            <Text fontSize="13px" color="fg.muted">
              Pesanan akan diperiksa penjual dulu sebelum stok dipotong dan nota dikirim.
            </Text>
          </Stack>

          {(fieldErrorCount > 1 || submitError) && (
            <Box ref={errorSummaryRef} tabIndex={-1} _focus={{ outline: "none" }}>
              <Alert.Root
                status="error"
                bg="status.danger.bg"
                color="status.danger.fg"
                borderWidth="1px"
                borderColor="status.danger.border"
                borderRadius="input"
                role="alert"
              >
                <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                <Alert.Content>
                  <Alert.Title fontSize="13px" fontWeight="700">
                    {submitError
                      ? "Permintaan belum berhasil dikirim"
                      : "Periksa kembali isian formulir"}
                  </Alert.Title>
                  <Alert.Description fontSize="12px">
                    {submitError ?? `Ada ${fieldErrorCount} kolom yang perlu dilengkapi.`}
                  </Alert.Description>
                </Alert.Content>
              </Alert.Root>
            </Box>
          )}

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Field.Root invalid={Boolean(errors.customerName)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Nama Anda
              </Field.Label>
              <Input
                type="text"
                autoComplete="name"
                placeholder="Contoh: Rani Wijaya"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value)
                  if (errors.customerName) {
                    setErrors((prev) => ({ ...prev, customerName: undefined }))
                  }
                }}
                bg="bg.subtle"
                borderColor={errors.customerName ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
              {errors.customerName && (
                <Field.ErrorText fontSize="12px" color="status.danger.fg">
                  {errors.customerName}
                </Field.ErrorText>
              )}
            </Field.Root>

            <Field.Root invalid={Boolean(errors.customerEmail)}>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Email{" "}
                <Text as="span" fontWeight="400" color="fg.muted">
                  (opsional, Nota PDF)
                </Text>
              </Field.Label>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="nama@email.com"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value)
                  if (errors.customerEmail) {
                    setErrors((prev) => ({ ...prev, customerEmail: undefined }))
                  }
                }}
                bg="bg.subtle"
                borderColor={errors.customerEmail ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
              {errors.customerEmail && (
                <Field.ErrorText fontSize="12px" color="status.danger.fg">
                  {errors.customerEmail}
                </Field.ErrorText>
              )}
            </Field.Root>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Field.Root>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                WhatsApp / Instagram{" "}
                <Text as="span" fontWeight="400" color="fg.muted">
                  (opsional)
                </Text>
              </Field.Label>
              <Input
                type="text"
                autoCapitalize="none"
                placeholder="Contoh: @rani.id atau 0812..."
                value={customerContact}
                onChange={(e) => setCustomerContact(e.target.value)}
                bg="bg.subtle"
                borderColor="border.subtle"
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
            </Field.Root>

            <Field.Root invalid={Boolean(errors.pickupDatetime)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Tanggal &amp; Jam Pengambilan
              </Field.Label>
              <Input
                type="datetime-local"
                value={pickupDatetime}
                onChange={(e) => {
                  setPickupDatetime(e.target.value)
                  if (errors.pickupDatetime) {
                    setErrors((prev) => ({ ...prev, pickupDatetime: undefined }))
                  }
                }}
                bg="bg.subtle"
                borderColor={errors.pickupDatetime ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
                className="tabular-nums"
                _focusVisible={{
                  borderColor: "brand.focusRing",
                  boxShadow: "0 0 0 1px #4A5A35",
                }}
              />
              {errors.pickupDatetime && (
                <Field.ErrorText fontSize="12px" color="status.danger.fg">
                  {errors.pickupDatetime}
                </Field.ErrorText>
              )}
            </Field.Root>
          </SimpleGrid>

          <Field.Root invalid={Boolean(errors.rawMessage)} required>
            <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
              Detail Pesanan
            </Field.Label>
            <Textarea
              rows={4}
              placeholder="Contoh: Kak mau custom budget 80k, nuansa biru, tambah kartu ucapan 'Selamat Sidang!'."
              value={rawMessage}
              onChange={(e) => {
                onRawMessageChange(e.target.value)
                if (errors.rawMessage) {
                  setErrors((prev) => ({ ...prev, rawMessage: undefined }))
                }
              }}
              bg="bg.subtle"
              borderColor={errors.rawMessage ? "status.danger.border" : "border.subtle"}
              borderRadius="input"
              fontSize={{ base: "16px", md: "14px" }}
              lineHeight="1.55"
              resize="vertical"
              _focusVisible={{
                borderColor: "brand.focusRing",
                boxShadow: "0 0 0 1px #4A5A35",
              }}
            />
            <Field.HelperText fontSize="12px" color="fg.muted">
              Tulis seperti chat biasa: pilih paket, jenis/warna bunga, budget, warna wrapping,
              dan teks kartu ucapan bila ada.
            </Field.HelperText>
            {errors.rawMessage && (
              <Field.ErrorText fontSize="12px" color="status.danger.fg">
                {errors.rawMessage}
              </Field.ErrorText>
            )}
          </Field.Root>

          <MotionButton
            type="submit"
            whileTap={{ scale: 0.97 }}
            w="full"
            minH="52px"
            rounded="full"
            bg="brand.solid"
            color="white"
            px={5}
            pr={2}
            mt={1}
            justifyContent="space-between"
            loading={createOrder.isPending}
            disabled={createOrder.isPending}
            loadingText="Mengirim permintaan..."
            _hover={{ opacity: 0.94 }}
            _focusVisible={{
              outline: "2px solid",
              outlineColor: "brand.focusRing",
              outlineOffset: "2px",
            }}
          >
            <Text as="span" fontSize="14px" fontWeight="700">
              Kirim Permintaan Pesanan
            </Text>
            <Flex
              w="36px"
              h="36px"
              align="center"
              justify="center"
              borderRadius="pill"
              bg="garden.sage"
              color="garden.ink"
            >
              <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
            </Flex>
          </MotionButton>
        </Stack>
      </form>
    </Card.Root>
  )
}
