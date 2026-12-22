import {
  Alert,
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react"
import { motion } from "motion/react"
import { useRef, useState, type FormEvent } from "react"
import { ApiClientError } from "../../api/client"
import { useCreatePublicOrder } from "../../api/hooks/publicOrder"
import type { PublicOrderResponse } from "../../api/types"
import { serializeCartToRawMessage, type CartEntry } from "./cartContext"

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
    if (customerEmail.trim() && !EMAIL_PATTERN.test(customerEmail.trim())) {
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
        customerEmail: customerEmail.trim() || undefined,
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
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Stack gap={0.5}>
              <Heading as="h2" fontFamily="display" fontSize="22px" fontWeight="600">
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
              minH="44px"
              px={4}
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
              </Field.Label>
              <Input
                type="text"
                autoComplete="name"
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
                  if (errors.customerEmail) setErrors((p) => ({ ...p, customerEmail: undefined }))
                }}
                bg="bg.subtle"
                borderColor={errors.customerEmail ? "status.danger.border" : "border.subtle"}
                borderRadius="input"
                minH="46px"
                fontSize={{ base: "16px", md: "14px" }}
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
              </Field.Label>
              <Input
                type="datetime-local"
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
            justifyContent="space-between"
            loading={createOrder.isPending}
            disabled={createOrder.isPending}
            loadingText="Mengirim permintaan..."
            _hover={{ opacity: 0.94 }}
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
