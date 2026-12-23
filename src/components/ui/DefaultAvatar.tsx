import { Flex } from "@chakra-ui/react"

export interface DefaultAvatarProps {
  size?: string
  borderRadius?: string
  title?: string
}

/**
 * Default user profile avatar showing a classic human silhouette (round head separated from torso)
 * in WCAG-safe Soft Garden tones.
 */
export function DefaultAvatar({
  size = "36px",
  borderRadius = "full",
  title,
}: DefaultAvatarProps) {
  return (
    <Flex
      w={size}
      h={size}
      flexShrink={0}
      borderRadius={borderRadius}
      bg="status.safe.bg"
      color="status.safe.fg"
      borderWidth="1px"
      borderColor="rgba(74, 90, 53, 0.2)"
      align="flex-end"
      justify="center"
      overflow="hidden"
      title={title}
      aria-hidden="true"
    >
      <svg
        width="76%"
        height="76%"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: "block" }}
      >
        <circle cx="12" cy="8" r="4.2" fill="currentColor" />
        <path
          d="M4 22.5C4 17.8 7.58 14.5 12 14.5C16.42 14.5 20 17.8 20 22.5V24H4V22.5Z"
          fill="currentColor"
        />
      </svg>
    </Flex>
  )
}
