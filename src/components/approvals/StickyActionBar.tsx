import { Box, Button, Flex, Text } from "@chakra-ui/react"
import { CheckCircle2, Edit3, Lock, XCircle } from "lucide-react"

export interface StickyActionBarProps {
  isLocked: boolean
  isPending: boolean
  isSubmitting: boolean
  onApprove: () => void
  onEditApprove: () => void
  onReject: () => void
}

export function StickyActionBar({
  isLocked,
  isPending,
  isSubmitting,
  onApprove,
  onEditApprove,
  onReject,
}: StickyActionBarProps) {
  if (!isPending) return null

  return (
    <Box
      position={{ base: "sticky", lg: "static" }}
      bottom={{ base: "72px", lg: "auto" }}
      zIndex={20}
      p={{ base: 3, lg: 4 }}
      borderRadius="20px"
      className="glass-navbar-float"
    >
      <Flex
        direction={{ base: "column", sm: "row" }}
        align={{ base: "stretch", sm: "center" }}
        justify="space-between"
        gap={2.5}
      >
        <Button
          type="button"
          minH="44px"
          px={4}
          rounded="full"
          variant="plain"
          bg="status.danger.bg"
          color="status.danger.fg"
          borderWidth="1px"
          borderColor="status.danger.border"
          disabled={isSubmitting}
          onClick={onReject}
        >
          <Flex align="center" justify="center" gap={1.5}>
            <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
            <Text as="span" fontSize="13px" fontWeight="700">
              Tolak
            </Text>
          </Flex>
        </Button>

        <Flex gap={2} direction={{ base: "column", sm: "row" }}>
          <Button
            type="button"
            minH="44px"
            px={4}
            rounded="full"
            variant="plain"
            className="glass-dash-chip"
            color="fg.default"
            disabled={isLocked || isSubmitting}
            onClick={onEditApprove}
          >
            <Flex align="center" justify="center" gap={1.5}>
              {isLocked ? (
                <Lock size={15} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Edit3 size={15} strokeWidth={1.75} aria-hidden="true" />
              )}
              <Text as="span" fontSize="13px" fontWeight="700">
                Edit &amp; Setujui
              </Text>
            </Flex>
          </Button>

          <Button
            type="button"
            minH="46px"
            px={5}
            rounded="full"
            variant="plain"
            className="btn-botanical-cta"
            disabled={isLocked || isSubmitting}
            loading={isSubmitting}
            onClick={onApprove}
            opacity={isLocked ? 0.55 : 1}
          >
            <Flex align="center" justify="center" gap={1.5}>
              {isLocked ? (
                <Lock size={15} strokeWidth={2} aria-hidden="true" />
              ) : (
                <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
              )}
              <Text as="span" fontSize="13px" fontWeight="700">
                {isLocked ? "Terkunci · Lengkapi Harga" : "Setujui Pesanan"}
              </Text>
            </Flex>
          </Button>
        </Flex>
      </Flex>
    </Box>
  )
}
