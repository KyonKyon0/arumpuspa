import { Button, Flex, Text } from "@chakra-ui/react"
import { Minus, Plus } from "lucide-react"
import type { MaterialDTO } from "../../api/types"
import { formatQuantity } from "../../utils/format"

export interface QuickStockOpnameControlProps {
  material: MaterialDTO
  disabled?: boolean
  onAdjust: (delta: number) => void
}

/**
 * Uses 0.5 step increments for sheet/meter materials (wrapping paper & ribbon)
 * and 1 for discrete units (batang, gram, pcs) per FR-02.
 */
export function QuickStockOpnameControl({
  material,
  disabled = false,
  onAdjust,
}: QuickStockOpnameControlProps) {
  const step =
    material.unit === "lembar" || material.unit === "meter" ? 0.5 : 1

  return (
    <Flex align="center" gap={1.5}>
      <Button
        type="button"
        size="sm"
        minW="44px"
        w="44px"
        minH="44px"
        h="44px"
        p={0}
        rounded="12px"
        variant="plain"
        className="glass-dash-chip"
        color="fg.default"
        disabled={disabled || material.stockQty <= 0}
        onClick={() => onAdjust(-step)}
        aria-label={`Kurangi ${step} ${material.unit} ${material.name}`}
      >
        <Minus size={15} strokeWidth={2} aria-hidden="true" />
      </Button>

      <Text
        minW="82px"
        textAlign="center"
        fontSize="13px"
        fontWeight="700"
        color="fg.default"
        className="tabular-nums"
      >
        {formatQuantity(material.stockQty, material.unit)}
      </Text>

      <Button
        type="button"
        size="sm"
        minW="44px"
        w="44px"
        minH="44px"
        h="44px"
        p={0}
        rounded="12px"
        variant="plain"
        className="glass-dash-chip"
        color="fg.default"
        disabled={disabled}
        onClick={() => onAdjust(step)}
        aria-label={`Tambah ${step} ${material.unit} ${material.name}`}
      >
        <Plus size={15} strokeWidth={2} aria-hidden="true" />
      </Button>
    </Flex>
  )
}
