import { Badge, Box, Button, Flex, Heading, Stack, Text } from "@chakra-ui/react"
import { ArrowUpRight, Play } from "lucide-react"
import { SIMULATOR_PRESETS } from "../../api/mocks/agentRuns"
import type { SimulatorPreset } from "../../components/agent/types"

export interface PresetSimulatorCardsProps {
  activePresetId: string | null
  disabled?: boolean
  onSelectPreset: (preset: SimulatorPreset) => void
}

const TONE_MAP = {
  safe: { bg: "status.safe.bg", color: "status.safe.fg", border: "border.subtle" },
  warn: { bg: "status.warn.bg", color: "status.warn.fg", border: "status.warn.border" },
  danger: {
    bg: "status.danger.bg",
    color: "status.danger.fg",
    border: "status.danger.border",
  },
} as const

export function PresetSimulatorCards({
  activePresetId,
  disabled = false,
  onSelectPreset,
}: PresetSimulatorCardsProps) {
  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={{ base: 4, md: 5 }}>
      <Stack gap={3}>
        <Flex align="center" justify="space-between" gap={2} wrap="wrap">
          <Stack gap={0.5}>
            <Heading as="h2" fontSize="15px" fontWeight="700" color="fg.default">
              3 Skenario Preset Simulator
            </Heading>
            <Text fontSize="12px" color="fg.muted">
              Klik satu skenario untuk melihat orkestrasi agen 3 tahap secara instan.
            </Text>
          </Stack>
          <Play size={16} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
        </Flex>

        <Stack gap={2.5}>
          {SIMULATOR_PRESETS.map((preset) => {
            const tone = TONE_MAP[preset.tone]
            const isActive = activePresetId === preset.id
            return (
              <Button
                key={preset.id}
                type="button"
                variant="plain"
                h="auto"
                p={3.5}
                w="full"
                textAlign="left"
                justifyContent="flex-start"
                borderRadius="16px"
                bg={isActive ? tone.bg : "bg.surface"}
                borderWidth="1px"
                borderColor={isActive ? tone.border : "border.subtle"}
                disabled={disabled}
                onClick={() => onSelectPreset(preset)}
                _hover={{ bg: tone.bg }}
                transition="background 160ms ease, transform 140ms ease"
                _active={{ transform: "scale(0.99)" }}
              >
                <Flex align="flex-start" justify="space-between" gap={3} w="full">
                  <Stack gap={1} minW={0} flex="1" whiteSpace="normal">
                    <Flex align="center" gap={2} wrap="wrap">
                      <Badge
                        rounded="full"
                        px={2}
                        py={0.5}
                        bg={tone.bg}
                        color={tone.color}
                        borderWidth="1px"
                        borderColor={tone.border}
                        fontSize="10px"
                        fontWeight="700"
                        textTransform="none"
                      >
                        {preset.tag}
                      </Badge>
                      <Text fontSize="13px" fontWeight="700" color="fg.default">
                        {preset.title}
                      </Text>
                    </Flex>
                    <Text fontSize="12px" color="fg.muted" lineHeight="1.45">
                      {preset.subtitle}
                    </Text>
                  </Stack>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.75}
                    color="#4A5A35"
                    style={{ flexShrink: 0, marginTop: 2 }}
                    aria-hidden="true"
                  />
                </Flex>
              </Button>
            )
          })}
        </Stack>
      </Stack>
    </Box>
  )
}
