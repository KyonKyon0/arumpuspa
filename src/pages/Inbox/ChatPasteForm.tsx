import {
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { SendHorizontal } from "lucide-react"
import { useState } from "react"
import type { ChatIntakeRequest } from "../../api/types"

export interface ChatPasteFormProps {
  isSubmitting: boolean
  onSubmit: (payload: ChatIntakeRequest) => Promise<void>
}

export function ChatPasteForm({ isSubmitting, onSubmit }: ChatPasteFormProps) {
  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerContact, setCustomerContact] = useState("")
  const [rawMessage, setRawMessage] = useState("")
  const [validationError, setValidationError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = rawMessage.trim()
    if (trimmed.length < 5) {
      setValidationError(
        "Pesan pesanan terlalu singkat. Masukkan minimal 5 karakter agar agen bisa menganalisis."
      )
      return
    }
    setValidationError(null)
    await onSubmit({
      source: "WEB_PASTE",
      customerName: customerName.trim() || undefined,
      customerEmail: customerEmail.trim() || undefined,
      customerContact: customerContact.trim() || undefined,
      rawMessage: trimmed,
    })
  }

  return (
    <Box
      as="form"
      onSubmit={handleSubmit}
      className="glass-dash-pane"
      borderRadius="22px"
      p={{ base: 4, md: 5 }}
    >
      <Stack gap={3.5}>
        <Stack gap={0.5}>
          <Heading as="h2" fontSize="15px" fontWeight="700" color="fg.default">
            Tempel Chat DM / WhatsApp
          </Heading>
          <Text fontSize="12px" color="fg.muted">
            Agen akan melakukan Triage (Order vs FAQ) lalu berhenti di Approval Gate.
          </Text>
        </Stack>

        <SimpleGrid columns={{ base: 1, sm: 2 }} gap={2.5}>
          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Nama Pembeli (opsional)
            </Field.Label>
            <Input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Mis. Rani"
              minH="44px"
              borderRadius="input"
              bg="bg.surface"
            />
          </Field.Root>
          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Kontak / DM (opsional)
            </Field.Label>
            <Input
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              placeholder="@rani.demo / 08xx"
              minH="44px"
              borderRadius="input"
              bg="bg.surface"
            />
          </Field.Root>
        </SimpleGrid>

        <Field.Root>
          <Field.Label fontSize="12px" fontWeight="600">
            Email Pembeli (opsional — untuk Nota PDF)
          </Field.Label>
          <Input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="pembeli@example.com"
            minH="44px"
            borderRadius="input"
            bg="bg.surface"
          />
        </Field.Root>

        <Field.Root invalid={Boolean(validationError)}>
          <Field.Label fontSize="12px" fontWeight="600">
            Teks Pesanan Bebas
          </Field.Label>
          <Textarea
            value={rawMessage}
            onChange={(e) => {
              setRawMessage(e.target.value)
              if (validationError) setValidationError(null)
            }}
            rows={4}
            placeholder="Contoh: Kak mau custom budget 80k bunga biru + kartu ucapan 'Selamat Sidang', ambil besok jam 10..."
            borderRadius="input"
            bg="bg.surface"
          />
          {validationError && (
            <Field.ErrorText fontSize="12px" fontWeight="600">
              {validationError}
            </Field.ErrorText>
          )}
        </Field.Root>

        <Button
          type="submit"
          minH="46px"
          w="full"
          rounded="full"
          variant="plain"
          className="btn-botanical-cta"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          <Flex align="center" justify="center" gap={2}>
            <SendHorizontal size={16} strokeWidth={2} aria-hidden="true" />
            <Text as="span" fontSize="14px" fontWeight="700">
              Analisis dengan Agen AI
            </Text>
          </Flex>
        </Button>
      </Stack>
    </Box>
  )
}
