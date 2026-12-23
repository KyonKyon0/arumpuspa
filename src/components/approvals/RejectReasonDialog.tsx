import {
  Button,
  Dialog,
  Field,
  Flex,
  Portal,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react"
import { useEffect, useState } from "react"

export interface RejectReasonDialogProps {
  open: boolean
  orderCode: string
  isSubmitting: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
}

export function RejectReasonDialog({
  open,
  orderCode,
  isSubmitting,
  onClose,
  onConfirm,
}: RejectReasonDialogProps) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setReason("")
      setError(null)
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (reason.trim().length < 5) {
      setError("Mohon tulis alasan penolakan minimal 5 karakter.")
      return
    }
    setError(null)
    await onConfirm(reason.trim())
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
    >
      <Portal>
        <Dialog.Backdrop className="glass-backdrop" />
        <Dialog.Positioner p={4}>
          <Dialog.Content
            as="form"
            onSubmit={handleSubmit}
            borderRadius="panel"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            boxShadow="floating"
            maxW="460px"
            w="full"
          >
            <Dialog.Header>
              <Dialog.Title fontSize="18px" fontWeight="700">
                Tolak Pesanan {orderCode}?
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <Stack gap={3}>
                <Text fontSize="13px" color="fg.muted" lineHeight="1.5">
                  Menolak pesanan tidak akan memotong stok bahan, tidak mengunci
                  slot produksi, dan tidak mencatat entri pembukuan.
                </Text>

                <Field.Root invalid={Boolean(error)} required>
                  <Field.Label fontSize="13px" fontWeight="600">
                    Alasan Penolakan
                  </Field.Label>
                  <Textarea
                    rows={3}
                    borderRadius="input"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value)
                      if (error) setError(null)
                    }}
                    placeholder="Mis. Slot besok penuh atau stok bunga utama habis."
                  />
                  {error && (
                    <Field.ErrorText fontSize="12px" fontWeight="600">
                      {error}
                    </Field.ErrorText>
                  )}
                </Field.Root>
              </Stack>
            </Dialog.Body>

            <Dialog.Footer>
              <Flex gap={2.5} justify="flex-end" w="full">
                <Button
                  type="button"
                  minH="44px"
                  px={4}
                  rounded="full"
                  variant="plain"
                  bg="bg.subtle"
                  color="fg.default"
                  onClick={onClose}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  minH="44px"
                  px={5}
                  rounded="full"
                  variant="plain"
                  bg="status.danger.bg"
                  color="status.danger.fg"
                  borderWidth="1px"
                  borderColor="status.danger.border"
                  fontWeight="700"
                  loading={isSubmitting}
                >
                  Konfirmasi Tolak
                </Button>
              </Flex>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
