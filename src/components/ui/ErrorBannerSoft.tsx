import { Alert, Button, Flex, Stack } from "@chakra-ui/react"
import { AlertCircle } from "lucide-react"

export interface ErrorBannerSoftProps {
  title: string
  message: string
  retryLabel?: string
  onRetry?: () => void
  isRetrying?: boolean
}

export function ErrorBannerSoft({
  title,
  message,
  retryLabel = "Coba Lagi",
  onRetry,
  isRetrying = false,
}: ErrorBannerSoftProps) {
  return (
    <Alert.Root
      status="error"
      bg="status.danger.bg"
      color="status.danger.fg"
      borderWidth="1px"
      borderColor="status.danger.border"
      borderRadius="card"
      role="alert"
    >
      <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
      <Alert.Content flex="1">
        <Flex
          align={{ base: "flex-start", sm: "center" }}
          justify="space-between"
          gap={3}
          wrap="wrap"
        >
          <Stack gap={0.5} minW={0}>
            <Alert.Title fontSize="13px" fontWeight="700">
              {title}
            </Alert.Title>
            <Alert.Description fontSize="12px" lineHeight="1.5">
              {message}
            </Alert.Description>
          </Stack>
          {onRetry && (
            <Button
              type="button"
              size="sm"
              minH="44px"
              px={4}
              rounded="full"
              bg="brand.solid"
              color="white"
              loading={isRetrying}
              onClick={onRetry}
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "brand.focusRing",
                outlineOffset: "2px",
              }}
            >
              {retryLabel}
            </Button>
          )}
        </Flex>
      </Alert.Content>
    </Alert.Root>
  )
}
