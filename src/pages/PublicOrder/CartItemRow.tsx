import {
  Box,
  Button,
  Flex,
  Heading,
  Image,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Check, Flower2, Minus, Plus, Sparkles, Trash2 } from "lucide-react"
import { formatRupiah } from "../../utils/format"
import type { CartEntry } from "./cartContext"

export function SelectionToggle({
  checked,
  label,
  onToggle,
}: {
  checked: boolean
  label: string
  onToggle: () => void
}) {
  return (
    <Button
      type="button"
      variant="plain"
      minW="40px"
      w="40px"
      minH="40px"
      h="40px"
      p={0}
      ml="-8px"
      rounded="full"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      aria-pressed={checked}
      aria-label={label}
      onClick={onToggle}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.focusRing",
        outlineOffset: "2px",
      }}
    >
      <Flex
        w="24px"
        h="24px"
        rounded="full"
        align="center"
        justify="center"
        bg={checked ? "garden.roseDeep" : "bg.surface"}
        borderWidth="1.5px"
        borderColor={checked ? "garden.roseDeep" : "border.subtle"}
        color="white"
        transition="background-color 140ms ease, border-color 140ms ease"
      >
        {checked && <Check size={13} strokeWidth={2.75} aria-hidden="true" />}
      </Flex>
    </Button>
  )
}

export interface CartItemRowProps {
  entry: CartEntry
  onToggle: () => void
  onUpdateQty: (delta: number) => void
  onRemove: () => void
}

export function CartItemRow({
  entry,
  onToggle,
  onUpdateQty,
  onRemove,
}: CartItemRowProps) {
  const isCustom = entry.kind === "CUSTOM_BOUQUET"
  const isBudget = entry.kind === "BUDGET_REQUEST"
  const lineTotal = entry.unitPrice * entry.qty

  return (
    <Flex
      direction={{ base: "column", sm: "row" }}
      align={{ base: "stretch", sm: "center" }}
      justify="space-between"
      gap={4}
      py={5}
    >
      <Flex align="flex-start" gap={{ base: 2.5, sm: 3.5 }} flex={1} minW={0}>
        <Box pt={{ base: 4, md: 6 }} flexShrink={0}>
          <SelectionToggle
            checked={entry.selected}
            label={`Pilih ${entry.name}`}
            onToggle={onToggle}
          />
        </Box>

        <Flex
          boxSize={{ base: "76px", md: "92px" }}
          flexShrink={0}
          borderRadius="18px"
          overflow="hidden"
          bg={isBudget ? "status.warn.bg" : "bg.subtle"}
          borderWidth="1px"
          borderColor="border.subtle"
          align="center"
          justify="center"
        >
          {entry.imageUrl ? (
            <Image
              src={entry.imageUrl}
              alt={entry.name}
              w="full"
              h="full"
              objectFit="cover"
            />
          ) : isBudget ? (
            <Sparkles size={28} strokeWidth={1.6} color="#7D5A1F" aria-hidden="true" />
          ) : (
            <Flower2 size={28} strokeWidth={1.6} color="#4A5A35" aria-hidden="true" />
          )}
        </Flex>

        <Stack gap={1.5} flex={1} minW={0}>
          <Flex align="flex-start" justify="space-between" gap={2}>
            <Heading
              as="h3"
              fontFamily="display"
              fontSize={{ base: "16px", md: "18px" }}
              fontWeight="600"
              color="fg.default"
              lineHeight="1.25"
            >
              {entry.name}
            </Heading>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              display={{ base: "inline-flex", sm: "none" }}
              minW="40px"
              minH="40px"
              p={0}
              rounded="full"
              color="fg.muted"
              aria-label={`Hapus ${entry.name}`}
              onClick={onRemove}
              _hover={{ bg: "status.danger.bg", color: "status.danger.fg" }}
            >
              <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </Flex>

          <Text fontSize="13px" color="fg.muted" lineHeight="1.45">
            {entry.subtitle}
          </Text>
          {entry.cardText && (
            <Text fontSize="12px" color="status.safe.fg">
              Kartu ucapan: &ldquo;{entry.cardText}&rdquo;
            </Text>
          )}

          <Flex align="center" justify="space-between" gap={3} wrap="wrap" pt={1}>
            <Flex
              align="center"
              borderWidth="1px"
              borderColor="border.subtle"
              borderRadius="pill"
              bg="bg.surface"
              px={0.5}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                minW="40px"
                minH="40px"
                p={0}
                rounded="full"
                aria-label={`Kurangi jumlah ${entry.name}`}
                onClick={() => onUpdateQty(-1)}
              >
                <Minus size={14} strokeWidth={2} aria-hidden="true" />
              </Button>
              <Text minW="28px" textAlign="center" fontSize="13px" fontWeight="700" className="tabular-nums">
                {entry.qty}
              </Text>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                minW="40px"
                minH="40px"
                p={0}
                rounded="full"
                aria-label={`Tambah jumlah ${entry.name}`}
                onClick={() => onUpdateQty(1)}
              >
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
              </Button>
            </Flex>

            <Stack display={{ base: "flex", sm: "none" }} gap={0} align="flex-end">
              <Text fontFamily="mono" fontSize="14px" fontWeight="700" className="tabular-nums">
                {formatRupiah(lineTotal)}
              </Text>
              {isCustom && (
                <Text fontSize="11px" color="fg.muted">
                  + jasa &amp; wrapping
                </Text>
              )}
            </Stack>
          </Flex>
        </Stack>
      </Flex>

      <Stack
        display={{ base: "none", sm: "flex" }}
        align="flex-end"
        justify="space-between"
        alignSelf="stretch"
        flexShrink={0}
        pl={2}
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          minW="36px"
          minH="36px"
          p={0}
          rounded="full"
          color="fg.muted"
          aria-label={`Hapus ${entry.name}`}
          onClick={onRemove}
          _hover={{ bg: "status.danger.bg", color: "status.danger.fg" }}
        >
          <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
        </Button>

        <Stack gap={0} align="flex-end">
          <Text
            fontFamily="mono"
            fontSize="15px"
            fontWeight="700"
            color="fg.default"
            className="tabular-nums"
          >
            {formatRupiah(lineTotal)}
          </Text>
          {isCustom && (
            <Text fontSize="11px" color="fg.muted" whiteSpace="nowrap">
              + jasa &amp; wrapping
            </Text>
          )}
        </Stack>
      </Stack>
    </Flex>
  )
}
