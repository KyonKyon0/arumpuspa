import { Button, Dialog, Flex, Portal, Text } from "@chakra-ui/react"
import { RotateCcw } from "lucide-react"
import { useState } from "react"
import { useResetDemo } from "../../api/hooks/auth"
import { toaster } from "../ui/Toaster"

export interface ResetDemoDialogProps {
  compact?: boolean
}

export function ResetDemoDialog({ compact = false }: ResetDemoDialogProps) {
  const [open, setOpen] = useState(false)
  const resetMutation = useResetDemo()

  const handleConfirm = async () => {
    try {
      await resetMutation.mutateAsync()
      toaster.create({
        title: "Data demo dipulihkan",
        description: "Stok, pesanan, slot, dan pembukuan kembali ke kondisi awal.",
        type: "success",
      })
      setOpen(false)
    } catch (error) {
      toaster.create({
        title: "Gagal mereset data demo",
        description: error instanceof Error ? error.message : "Silakan coba lagi.",
        type: "error",
      })
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => setOpen(details.open)}
      placement="center"
      role="alertdialog"
    >
      <Dialog.Trigger asChild>
        {compact ? (
          <Button
            variant="outline"
            size="sm"
            minH="44px"
            minW="44px"
            p={0}
            rounded="full"
            borderColor="border.subtle"
            color="fg.default"
            aria-label="Reset data demo"
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
          >
            <RotateCcw size={17} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="outline"
            w="full"
            minH="44px"
            rounded="full"
            borderColor="border.subtle"
            color="fg.default"
            justifyContent="flex-start"
            px={4}
            _hover={{ bg: "bg.subtle" }}
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.focusRing", outlineOffset: "2px" }}
          >
            <Flex align="center" gap={2.5}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="sm" fontWeight="600">
                Reset Data Demo
              </Text>
            </Flex>
          </Button>
        )}
      </Dialog.Trigger>

      <Portal>
        <Dialog.Backdrop bg="rgba(30, 36, 27, 0.35)" />
        <Dialog.Positioner px={4}>
          <Dialog.Content
            bg="bg.surface"
            borderRadius="panel"
            borderWidth="1px"
            borderColor="border.subtle"
            boxShadow="floating"
            p={6}
            maxW="420px"
          >
            <Dialog.Header p={0} mb={3}>
              <Dialog.Title fontSize="18px" fontWeight="700" color="fg.default">
                Pulihkan data toko demo?
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.Body p={0} mb={6}>
              <Text fontSize="sm" color="fg.muted" lineHeight="1.6">
                Seluruh perubahan percobaan di toko demo (pesanan, stok bahan, draf restock,
                dan pembukuan) akan dikembalikan ke data awal sintetis.
              </Text>
            </Dialog.Body>

            <Dialog.Footer p={0} gap={2.5} justifyContent="flex-end">
              <Dialog.ActionTrigger asChild>
                <Button
                  variant="outline"
                  rounded="full"
                  minH="44px"
                  px={5}
                  borderColor="border.subtle"
                  color="fg.default"
                >
                  Batal
                </Button>
              </Dialog.ActionTrigger>
              <Button
                rounded="full"
                minH="44px"
                px={5}
                bg="status.danger.bg"
                color="status.danger.fg"
                borderWidth="1px"
                borderColor="status.danger.border"
                loading={resetMutation.isPending}
                onClick={handleConfirm}
              >
                Reset Sekarang
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
