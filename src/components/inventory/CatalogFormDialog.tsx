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
import { Plus, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import type {
  CatalogItemDTO,
  CatalogItemType,
  CraftType,
  MaterialDTO,
} from "../../api/types"
import type { CatalogFormValues } from "./types"
import { CatalogImageUploader } from "./CatalogImageUploader"

export interface CatalogFormDialogProps {
  open: boolean
  editing: CatalogItemDTO | null
  materials: MaterialDTO[]
  isSaving: boolean
  onClose: () => void
  onSubmit: (values: CatalogFormValues) => Promise<void>
}

const DEFAULT_VALUES: CatalogFormValues = {
  name: "",
  itemType: "CENTERPIECE",
  craftType: "PIPEWIRE",
  sellingPrice: "10000",
  stemsPerPack: "1",
  craftMinutes: "20",
  imageUrl: "",
  bomRecipe: [],
  isActive: true,
}

export function CatalogFormDialog({
  open,
  editing,
  materials,
  isSaving,
  onClose,
  onSubmit,
}: CatalogFormDialogProps) {
  const [values, setValues] = useState<CatalogFormValues>(DEFAULT_VALUES)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (editing) {
      setValues({
        name: editing.name,
        itemType: editing.itemType,
        craftType: editing.craftType,
        sellingPrice: String(editing.sellingPrice),
        stemsPerPack: String(editing.stemsPerPack),
        craftMinutes: String(editing.craftMinutes),
        imageUrl: editing.imageUrl ?? "",
        bomRecipe: editing.bomRecipe.map((b) => ({ ...b })),
        isActive: editing.isActive,
      })
    } else {
      setValues(DEFAULT_VALUES)
    }
  }, [open, editing])

  const handleAddBomRow = () => {
    const firstAvailable = materials.find(
      (m) => !values.bomRecipe.some((b) => b.materialId === m.id)
    )
    if (!firstAvailable) return
    setValues((prev) => ({
      ...prev,
      bomRecipe: [
        ...prev.bomRecipe,
        { materialId: firstAvailable.id, qtyNeeded: 1 },
      ],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!values.name.trim()) {
      setError("Nama item katalog wajib diisi.")
      return
    }
    const price = Number(values.sellingPrice)
    const stems = Number(values.stemsPerPack)
    const mins = Number(values.craftMinutes)
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(stems) ||
      stems < 1 ||
      !Number.isFinite(mins) ||
      mins < 1
    ) {
      setError("Harga >= 0, tangkai/pack >= 1, dan menit kerja >= 1.")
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
            maxW="560px"
            w="full"
            maxH="90dvh"
            overflowY="auto"
            className="sheet-scroll"
          >
            <Dialog.Header>
              <Dialog.Title fontSize="18px" fontWeight="700">
                {editing ? "Edit Item Katalog & BOM" : "Tambah Item Katalog"}
              </Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <Stack gap={3.5}>
                <Field.Root required>
                  <Field.Label fontSize="13px" fontWeight="600">
                    Nama Produk / Bunga
                  </Field.Label>
                  <Input
                    value={values.name}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Mis. Forget Me Not"
                    borderRadius="input"
                    minH="44px"
                  />
                </Field.Root>

                <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Tipe Item
                    </Field.Label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={values.itemType}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            itemType: e.target.value as CatalogItemType,
                          }))
                        }
                        borderRadius="input"
                        minH="44px"
                      >
                        <option value="PACKAGE">Paket Jadi</option>
                        <option value="CENTERPIECE">Bunga Utama</option>
                        <option value="FILLER">Filler</option>
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Jenis Kerajinan
                    </Field.Label>
                    <NativeSelect.Root>
                      <NativeSelect.Field
                        value={values.craftType}
                        onChange={(e) =>
                          setValues((prev) => ({
                            ...prev,
                            craftType: e.target.value as CraftType,
                          }))
                        }
                        borderRadius="input"
                        minH="44px"
                      >
                        <option value="PIPEWIRE">Kawat Bulu (Pipewire)</option>
                        <option value="CROCHET">Crochet (Rajut)</option>
                        <option value="ARTIFICIAL">Artifisial</option>
                        <option value="MIXED">Campuran</option>
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                  </Field.Root>
                </SimpleGrid>

                <SimpleGrid columns={{ base: 1, sm: 3 }} gap={3}>
                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Harga Jual (Rp)
                    </Field.Label>
                    <Input
                      type="number"
                      min={0}
                      step="500"
                      value={values.sellingPrice}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          sellingPrice: e.target.value,
                        }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Tangkai / Pack
                    </Field.Label>
                    <Input
                      type="number"
                      min={1}
                      step="1"
                      value={values.stemsPerPack}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          stemsPerPack: e.target.value,
                        }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label fontSize="13px" fontWeight="600">
                      Menit Kerja
                    </Field.Label>
                    <Input
                      type="number"
                      min={1}
                      step="5"
                      value={values.craftMinutes}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          craftMinutes: e.target.value,
                        }))
                      }
                      borderRadius="input"
                      minH="44px"
                      className="tabular-nums"
                    />
                  </Field.Root>
                </SimpleGrid>

                <CatalogImageUploader
                  value={values.imageUrl}
                  onChange={(nextUrl) =>
                    setValues((prev) => ({ ...prev, imageUrl: nextUrl }))
                  }
                  disabled={isSaving}
                />

                {/* BOM recipe editor */}
                <Stack gap={2} pt={1}>
                  <Flex align="center" justify="space-between" gap={2}>
                    <Text fontSize="13px" fontWeight="700" color="fg.default">
                      Resep Bahan Baku (BOM)
                    </Text>
                    <Button
                      type="button"
                      size="xs"
                      minH="34px"
                      px={3}
                      rounded="full"
                      variant="plain"
                      bg="status.safe.bg"
                      color="status.safe.fg"
                      disabled={values.bomRecipe.length >= materials.length}
                      onClick={handleAddBomRow}
                    >
                      <Flex align="center" gap={1}>
                        <Plus size={13} strokeWidth={2} aria-hidden="true" />
                        <Text as="span" fontSize="12px" fontWeight="600">
                          Tambah Bahan
                        </Text>
                      </Flex>
                    </Button>
                  </Flex>

                  {values.bomRecipe.length === 0 ? (
                    <Text fontSize="12px" color="fg.muted">
                      Belum ada resep bahan terhubung. Klik &ldquo;Tambah Bahan&rdquo;
                      untuk memotong stok otomatis saat pesanan disetujui.
                    </Text>
                  ) : (
                    values.bomRecipe.map((row, idx) => (
                      <Flex key={`${row.materialId}-${idx}`} gap={2} align="center">
                        <NativeSelect.Root flex="1" minW={0}>
                          <NativeSelect.Field
                            value={row.materialId}
                            onChange={(e) => {
                              const next = [...values.bomRecipe]
                              next[idx] = { ...next[idx], materialId: e.target.value }
                              setValues((prev) => ({ ...prev, bomRecipe: next }))
                            }}
                            borderRadius="input"
                            minH="44px"
                          >
                            {materials.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.unit})
                              </option>
                            ))}
                          </NativeSelect.Field>
                          <NativeSelect.Indicator />
                        </NativeSelect.Root>

                        <Input
                          type="number"
                          min={0.5}
                          step="0.5"
                          w="88px"
                          minH="44px"
                          borderRadius="input"
                          className="tabular-nums"
                          value={row.qtyNeeded}
                          onChange={(e) => {
                            const next = [...values.bomRecipe]
                            next[idx] = {
                              ...next[idx],
                              qtyNeeded: Math.max(0, Number(e.target.value) || 0),
                            }
                            setValues((prev) => ({ ...prev, bomRecipe: next }))
                          }}
                          aria-label="Jumlah bahan BOM"
                        />

                        <Button
                          type="button"
                          size="sm"
                          minW="44px"
                          minH="44px"
                          p={0}
                          rounded="12px"
                          variant="plain"
                          bg="status.danger.bg"
                          color="status.danger.fg"
                          aria-label="Hapus baris BOM"
                          onClick={() =>
                            setValues((prev) => ({
                              ...prev,
                              bomRecipe: prev.bomRecipe.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                        </Button>
                      </Flex>
                    ))
                  )}
                </Stack>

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
                  {editing ? "Simpan Item" : "Tambah ke Katalog"}
                </Button>
              </Flex>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
