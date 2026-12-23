import { Flex, Heading, Stack, Text } from "@chakra-ui/react"
import type { ReactNode } from "react"

export interface PageHeaderProps {
  title: string
  description: string
  action?: ReactNode
  badge?: ReactNode
  /** When true, hides heading on desktop because DashboardTopbar already renders it. */
  mobileOnlyTitle?: boolean
}

export function PageHeader({
  title,
  description,
  action,
  badge,
  mobileOnlyTitle = false,
}: PageHeaderProps) {
  return (
    <Flex
      align={{ base: "flex-start", md: "center" }}
      justify="space-between"
      gap={3}
      wrap="wrap"
    >
      <Stack
        display={mobileOnlyTitle ? { base: "flex", lg: "none" } : "flex"}
        gap={0.5}
        minW={0}
      >
        <Flex align="center" gap={2.5} wrap="wrap">
          <Heading
            as="h1"
            fontSize={{ base: "22px", md: "24px" }}
            fontWeight="700"
            color="fg.default"
            letterSpacing="-0.02em"
          >
            {title}
          </Heading>
          {badge}
        </Flex>
        <Text fontSize="13px" color="fg.muted">
          {description}
        </Text>
      </Stack>

      {mobileOnlyTitle && (
        <Text display={{ base: "none", lg: "block" }} fontSize="13px" color="fg.muted">
          {description}
        </Text>
      )}

      {action && (
        <Flex align="center" gap={2} wrap="wrap" flexShrink={0}>
          {action}
        </Flex>
      )}
    </Flex>
  )
}
