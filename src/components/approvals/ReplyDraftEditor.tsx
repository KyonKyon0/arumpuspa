import {
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { Check, Copy } from "lucide-react"
import { useState } from "react"
import type { PaymentStatus } from "../../api/types"
import type { ReplyDraftEditorProps } from "./types"

export function ReplyDraftEditor({
  value,
  customerEmail,
  paymentStatus,
  serviceFee,
  totalPrice,
  onChangeReply,
  onChangeEmail,
  onChangePaymentStatus,
  onChangeServiceFee,
  onChangeTotalPrice,
  disabled = false,
}: ReplyDraftEditorProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
      <Stack gap={3.5}>
        <Flex align="center" justify="space-between" gap={2} wrap="wrap">
          <Heading as="h3" fontSize="15px" fontWeight="700" color="fg.default">
            Penyesuaian Final &amp; Draf Balasan
          </Heading>
          <Button
            type="button"
            size="xs"
            minH="36px"
            px={3}
            rounded="full"
            variant="plain"
            className="glass-dash-chip"
            color="fg.default"
            onClick={() => void handleCopy()}
          >
            <Flex align="center" gap={1.5}>
              {copied ? (
                <Check size={13} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
              )}
              <Text as="span" fontSize="12px" fontWeight="600">
                {copied ? "Tersalin" : "Salin Draf"}
              </Text>
            </Flex>
          </Button>
        </Flex>

        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3}>
          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Email Pembeli (Nota PDF)
            </Field.Label>
            <Input
              type="email"
              minH="44px"
              borderRadius="12px"
              bg="bg.surface"
              disabled={disabled}
              value={customerEmail}
              placeholder="opsional@example.com"
              onChange={(e) => onChangeEmail(e.target.value)}
            />
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Status Pembayaran
            </Field.Label>
            <NativeSelect.Root disabled={disabled}>
              <NativeSelect.Field
                minH="44px"
                borderRadius="12px"
                bg="bg.surface"
                value={paymentStatus}
                onChange={(e) =>
                  onChangePaymentStatus(e.target.value as PaymentStatus)
                }
              >
                <option value="UNPAID">Belum Bayar</option>
                <option value="DP">DP</option>
                <option value="PAID">Lunas</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Biaya Jasa &amp; Wrap (Rp)
            </Field.Label>
            <Input
              type="number"
              min={0}
              step="5000"
              minH="44px"
              borderRadius="12px"
              bg="bg.surface"
              className="tabular-nums"
              disabled={disabled}
              value={serviceFee}
              onChange={(e) => onChangeServiceFee(Math.max(0, Number(e.target.value) || 0))}
            />
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="12px" fontWeight="600">
              Total Final (Rp)
            </Field.Label>
            <Input
              type="number"
              min={0}
              step="1000"
              minH="44px"
              borderRadius="12px"
              bg="bg.surface"
              className="tabular-nums"
              disabled={disabled}
              value={totalPrice}
              onChange={(e) => onChangeTotalPrice(Math.max(0, Number(e.target.value) || 0))}
            />
          </Field.Root>
        </SimpleGrid>

        <Field.Root>
          <Field.Label fontSize="12px" fontWeight="600">
            Draf Balasan DM / WhatsApp
          </Field.Label>
          <Textarea
            rows={3}
            borderRadius="12px"
            bg="bg.surface"
            disabled={disabled}
            value={value}
            onChange={(e) => onChangeReply(e.target.value)}
            placeholder="Tulis balasan ramah untuk dikirim ke pembeli..."
          />
        </Field.Root>
      </Stack>
    </Box>
  )
}
