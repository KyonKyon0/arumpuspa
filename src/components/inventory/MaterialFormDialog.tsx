import {
  Button,
  Dialog,
  Field,
  Flex,
  Input,
  NativeSelect,
  Portal,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { useEffect, useState } from "react"
import type { MaterialCategory, MaterialDTO, MaterialUnit } from "../../api/types"
import type { MaterialFormValues } from "./types"

export interface MaterialFormDialogProps {
  open: boolean
  editing: MaterialDTO | null
  isSaving: boolean
  onClose: () => void
  onSubmit: (values: MaterialFormValues) => Promise<void>
}

const DEFAULT_VALUES: MaterialFormValues = {
  name: "",
  category: "WRAPPING",
  color: "",
  unit: "lembar",
  stockQty: "0",
  minStock: "3",
  unitCost: "3000",
}

const CATEGORIES: { value: MaterialCategory; label: string }[] = [
  { value: "WRAPPING", label: "Kertas Wrapping" },
  { value: "RIBBON", label: "Pita / Ribbon" },
  { value: "PIPEWIRE", label: "Kawat Bulu (Pipewire)" },
  { value: "YARN", label: "Benang Crochet" },
  { value: "ARTIFICIAL", label: "Bunga Artifisial" },
  { value: "ACCESSORY", label: "Aksesoris / Kartu" },
]

const UNITS: { value: MaterialUnit; label: string }[] = [
  { value: "lembar", label: "lembar (desimal 0,5)" },
  { value: "meter", label: "meter (desimal)" },
  { value: "batang", label: "batang" },
  { value: "gram", label: "gram" },
  { value: "pcs", label: "pcs" },
]

export function MaterialFormDialog({
  open,
  editing,
  isSaving,
  onClose,
  onSubmit,
}: MaterialFormDialogProps) {
  const [values, setValues] = useState<MaterialFormValues>(DEFAULT_VALUES)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (editing) {
      setValues({
        name: editing.name,
        category: editing.category,
        color: editing.color,
        unit: editing.unit,
        stockQty: String(editing.stockQty),
        minStock: String(editing.minStock),
        unitCost: String(editing.unitCost),
      })
    } else {
      setValues(DEFAULT_VALUES)
    }
  }, [open, editing])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!values.name.trim()) {
      setError("Nama bahan wajib diisi.")
      return
    }
    const stockNum = Number(values.stockQty)
    const minNum = Number(values.minStock)
    const costNum = Number(values.unitCost)
    if (
      !Number.isFinite(stockNum) ||
      stockNum < 0 ||
      !Number.isFinite(minNum) ||
      minNum < 0 ||
      !Number.isFinite(costNum) ||
      costNum < 0
    ) {
      setError("Stok, batas minimum, dan modal satuan harus angka >= 0.")
      return
    }
    setError(null)
    await onSubmit(values)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
    >
      <Portal>
        <Dialog.Backdrop className="glass-backdrop" />
        <Dialog.Positioner p={{ base: 3, md: 4 }}>
          <Dialog.Content
            as="form"
            onSubmit={handleSubmit}
            borderRadius="panel"
            bg="bg.surface"
            borderWidth="1px"
            borderColor="border.subtle"
            boxShadow="floating"
            maxW="520px"
            w="full"
            maxH="90dvh"
            overflowY="auto"
            className="sheet-scroll"
          >
            <Dialog.Header>
              <Dialog.Title fontSize="18px" fontWeight="700">
                {editing ? "Edit Bahan Baku" : "Tambah Bahan Baku"}
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <Stack gap={3.5}>
                <Field.Root required>
                  <Field.Label fontSize="13px" fontWeight="600">
                    Nama Bahan
                  </Field.Label>
                  <Input
                    value={values.name}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Mis. Kertas Wrapping Sage"
                    borderRadius="input"
                    minH="44px"
                  />
                </Field.Root>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Kategori
                    </Field.Label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={values.category}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            category: e.target.value as MaterialCategory,
                          }))
                        }
                        borderRadius="input"
                        minH="44px"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Warna
                    </Field.Label>
                    <Input
                      value={values.color}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, color: e.target.value }))
                      }
                      placeholder="biru / pink / sage"
                      borderRadius="input"
                      minH="44px"
                    />
                  </Field.Root>
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Satuan
                    </Field.Label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={values.unit}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            unit: e.target.value as MaterialUnit,
                          }))
                        }
                        borderRadius="input"
                        minH="44px"
                      >
                        {UNITS.map((unit) => (
                          <option key={unit.value} value={unit.value}>
                            {unit.label}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Modal / Unit (Rp)
                    </Field.Label>
                    <Input
                      type="number"
                      min={0}
                      step="100"
                      value={values.unitCost}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, unitCost: e.target.value }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Stok Saat Ini
                    </Field.Label>
                    <Input
                      type="number"
                      min={0}
                      step={
                        values.unit === "lembar" || values.unit === "meter"
                          ? "0.5"
                          : "1"
                      }
                      value={values.stockQty}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, stockQty: e.target.value }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Batas Minimum
                    </Field.Label>
                    <Input
                      type="number"
                      min={0}
                      step={
                        values.unit === "lembar" || values.unit === "meter"
                          ? "0.5"
                          : "1"
                      }
                      value={values.minStock}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, minStock: e.target.value }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>
                </SimpleGrid>

                {error && (
                  <Text fontSize="12px" color="status.danger.fg" fontWeight="600">
                    {error}
                  </Text>
                )}
              </Stack>
            </Dialog.Body>

            <Dialog.Footer>
              <Flex gap={2.5} justify="flex-end" w="full">
                <Button
                  type="button"
                  minH="44px"
                  px={4}
                  rounded="full"
                  variant="plain"
                  bg="bg.subtle"
                  color="fg.default"
                  onClick={onClose}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  minH="44px"
                  px={5}
                  rounded="full"
                  variant="plain"
                  className="btn-botanical-cta"
                  loading={isSaving}
                >
                  {editing ? "Simpan Perubahan" : "Tambah Bahan"}
                </Button>
              </Flex>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
