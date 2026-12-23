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
  if (mobileOnlyTitle && !action) {
    return (
      <Stack display={{ base: "flex", lg: "none" }} gap={0.5} minW={0}>
        <Flex align="center" gap={2.5} wrap="wrap">
          <Heading
            as="h1"
            fontSize="22px"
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
    )
  }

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

      {action && (
        <Flex align="center" gap={2} wrap="wrap" flexShrink={0} ml={{ lg: mobileOnlyTitle ? "auto" : undefined }}>
          {action}
        </Flex>
      )}
    </Flex>
  )
}
