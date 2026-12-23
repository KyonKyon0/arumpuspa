import { Box, Flex, Heading, Stack, Text } from "@chakra-ui/react"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export interface EmptyStateCardProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateCardProps) {
  return (
    <Box
      className="glass-dash-pane"
      borderRadius="22px"
      p={{ base: 6, md: 8 }}
      textAlign="center"
    >
      <Stack align="center" gap={3} maxW="420px" mx="auto">
        <Flex
          w="48px"
          h="48px"
          borderRadius="full"
          align="center"
          justify="center"
          bg="status.safe.bg"
          color="status.safe.fg"
        >
          <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
        </Flex>
        <Stack gap={1}>
          <Heading as="h3" fontSize="16px" fontWeight="700" color="fg.default">
            {title}
          </Heading>
          <Text fontSize="13px" color="fg.muted" lineHeight="1.55">
            {description}
          </Text>
        </Stack>
        {action && <Box pt={1}>{action}</Box>}
      </Stack>
    </Box>
  )
}
