import {
  Alert,
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  Input,
  Separator,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { AlertCircle, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { ApiClientError } from "../../api/client"
import { useCreatePublicOrder } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"
import { serializeCartToRawMessage, type CartEntry } from "./cartContext"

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
  if (Number.isNaN(date.getTime())) return localValue
  const offsetMinutes = -date.getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? "+" : "-"
  const abs = Math.abs(offsetMinutes)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${localValue}:00${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FieldErrors {
  customerName?: string
  customerEmail?: string
  pickupDatetime?: string
}

export interface CartCheckoutFormProps {
  storeSlug: string
  selectedItems: CartEntry[]
  onBack: () => void
  onSuccess: (
    receipt: PublicOrderResponse,
    summary: { customerName: string; pickupDatetime: string }
  ) => void
}

export function CartCheckoutForm({
  storeSlug,
  selectedItems,
  onBack,
  onSuccess,
}: CartCheckoutFormProps) {
  const createOrder = useCreatePublicOrder(storeSlug)
  const errorRef = useRef<HTMLDivElement>(null)

  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerContact, setCustomerContact] = useState("")
  const [pickupDatetime, setPickupDatetime] = useState(getDefaultPickupLocalValue)
  const [extraNote, setExtraNote] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)

  const validate = (): FieldErrors => {
    const next: FieldErrors = {}
    if (customerName.trim().length < 2) {
      next.customerName = "Nama penerima wajib diisi (minimal 2 karakter)."
    }
    if (!customerEmail.trim()) {
      next.customerEmail = "Email wajib diisi untuk pengiriman Nota PDF."
    } else if (!EMAIL_PATTERN.test(customerEmail.trim())) {
      next.customerEmail = "Format email belum sesuai (contoh: nama@email.com)."
    }
    if (!pickupDatetime || Number.isNaN(new Date(pickupDatetime).getTime())) {
      next.pickupDatetime = "Pilih tanggal dan jam pengambilan yang valid."
    }
    return next
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (createOrder.isPending || selectedItems.length === 0) return

    setSubmitError(null)
    const validation = validate()
    setErrors(validation)
    if (Object.keys(validation).length > 0) {
      window.setTimeout(() => errorRef.current?.focus(), 0)
      return
    }

    const pickupIso = toIsoWithLocalOffset(pickupDatetime)
    const rawMessage = serializeCartToRawMessage(selectedItems, extraNote)

    try {
      const receipt = await createOrder.mutateAsync({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerContact: customerContact.trim() || undefined,
        pickupDatetime: pickupIso,
        rawMessage,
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
      window.setTimeout(() => errorRef.current?.focus(), 0)
    }
  }

  return (
    <Card.Root
      bg="bg.surface"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="panel"
      boxShadow="soft"
      p={{ base: 5, md: 7 }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap={5}>
          <Flex
            direction={{ base: "column-reverse", sm: "row" }}
            align={{ base: "flex-start", sm: "center" }}
            justify="space-between"
            gap={3}
          >
            <Stack gap={0.5}>
              <Heading as="h2" fontFamily="display" fontSize={{ base: "20px", md: "22px" }} fontWeight="600">
                Data Penerima &amp; Pengambilan
              </Heading>
              <Text fontSize="13px" color="fg.muted">
                {selectedItems.length} item terpilih akan dikirim ke penjual untuk diverifikasi.
              </Text>
            </Stack>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              minH="40px"
              px={{ base: 2, sm: 4 }}
              ml={{ base: -2, sm: 0 }}
              rounded="full"
              color="fg.muted"
              onClick={onBack}
            >
              <Flex align="center" gap={1.5}>
                <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="13px" fontWeight="600">
                  Kembali ke Keranjang
                </Text>
              </Flex>
            </Button>
          </Flex>

          {submitError && (
            <Box ref={errorRef} tabIndex={-1} _focus={{ outline: "none" }}>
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
                    Permintaan belum berhasil dikirim
                  </Alert.Title>
                  <Alert.Description fontSize="12px">{submitError}</Alert.Description>
                </Alert.Content>
              </Alert.Root>
            </Box>
          )}

          <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
            <Field.Root invalid={Boolean(errors.customerName)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Nama Anda
                <Field.RequiredIndicator color="status.danger.fg" />
              </Field.Label>
              <Input
                type="text"
                autoComplete="name"
                required
                placeholder="Contoh: Rani Wijaya"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value)
                  if (errors.customerName) setErrors((p) => ({ ...p, customerName: undefined }))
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

            <Field.Root invalid={Boolean(errors.customerEmail)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Email{" "}
                <Text as="span" fontWeight="400" color="fg.muted">
                  (Nota PDF)
                </Text>
                <Field.RequiredIndicator color="status.danger.fg" />
              </Field.Label>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                required
                placeholder="nama@email.com"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value)
                  if (errors.customerEmail) setErrors((p) => ({ ...p, customerEmail: undefined }))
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
              />
            </Field.Root>

            <Field.Root invalid={Boolean(errors.pickupDatetime)} required>
              <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
                Tanggal &amp; Jam Pengambilan
                <Field.RequiredIndicator color="status.danger.fg" />
              </Field.Label>
              <Input
                type="datetime-local"
                required
                value={pickupDatetime}
                onChange={(e) => {
                  setPickupDatetime(e.target.value)
                  if (errors.pickupDatetime) setErrors((p) => ({ ...p, pickupDatetime: undefined }))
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

          <Field.Root>
            <Field.Label fontSize="13px" fontWeight="600" color="fg.default">
              Catatan Tambahan{" "}
              <Text as="span" fontWeight="400" color="fg.muted">
                (opsional)
              </Text>
            </Field.Label>
            <Textarea
              rows={3}
              placeholder="Contoh: Kartu ucapan untuk semua buket disatukan, ambil sekitar jam 10.00 WIB."
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              bg="bg.subtle"
              borderColor="border.subtle"
              borderRadius="input"
              fontSize={{ base: "16px", md: "14px" }}
              resize="vertical"
            />
          </Field.Root>

          <Separator borderColor="border.subtle" />

          <Flex
            direction={{ base: "column-reverse", sm: "row" }}
            align={{ base: "stretch", sm: "center" }}
            justify="space-between"
            gap={4}
          >
            <Flex align="center" gap={2} color="fg.muted">
              <ShieldCheck size={16} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
              <Text fontSize="12px" lineHeight="1.45">
                Dicek penjual dulu sebelum stok dipotong &amp; Nota PDF dikirim ke email Anda.
              </Text>
            </Flex>

            <Button
              type="submit"
              variant="plain"
              className="btn-botanical-cta"
              w={{ base: "full", sm: "auto" }}
              minH="50px"
              px={7}
              rounded="full"
              flexShrink={0}
              loading={createOrder.isPending}
              disabled={createOrder.isPending}
              loadingText="Mengirim pesanan..."
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "3px",
              }}
            >
              <Flex align="center" justify="center" gap={2.5}>
                <Text as="span" fontSize="14px" fontWeight="700" letterSpacing="0.01em">
                  Kirim Permintaan Pesanan
                </Text>
                <Flex
                  className="cta-arrow"
                  w="24px"
                  h="24px"
                  align="center"
                  justify="center"
                  borderRadius="pill"
                  bg="rgba(255, 255, 255, 0.18)"
                >
                  <ArrowRight size={14} strokeWidth={2.25} aria-hidden="true" />
                </Flex>
              </Flex>
            </Button>
          </Flex>
        </Stack>
      </form>
    </Card.Root>
  )
}
