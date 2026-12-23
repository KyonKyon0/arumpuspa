import {
  Box,
  Checkbox,
  Field,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react"
import { Lock, LockOpen } from "lucide-react"
import { motion } from "motion/react"
import { StatusBadge } from "../ui/StatusBadge"
import type { NonCatalogPricingBoxProps } from "./types"

const MotionBox = motion.create(Box)

export function NonCatalogPricingBox({
  items,
  drafts,
  isLocked,
  onChange,
}: NonCatalogPricingBoxProps) {
  const nonCatalogItems = items.filter((item) => item.isNonCatalog)
  if (nonCatalogItems.length === 0) return null

  return (
    <MotionBox
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      p={4}
      borderRadius="18px"
      bg={isLocked ? "status.danger.bg" : "status.safe.bg"}
      borderWidth="1.5px"
      borderColor={isLocked ? "status.danger.border" : "garden.sage"}
      style={{
        transition: "background-color 220ms ease, border-color 220ms ease",
      }}
    >
      <Stack gap={3.5}>
        <Flex align="flex-start" justify="space-between" gap={2} wrap="wrap">
          <Flex align="center" gap={2}>
            {isLocked ? (
              <Lock size={17} strokeWidth={2} color="#8E5252" aria-hidden="true" />
            ) : (
              <LockOpen size={17} strokeWidth={2} color="#4A5A35" aria-hidden="true" />
            )}
            <Heading
              as="h3"
              fontSize="14px"
              fontWeight="700"
              color={isLocked ? "status.danger.fg" : "status.safe.fg"}
            >
              {isLocked
                ? "Non-Catalog Lock Aktif — Lengkapi Harga & Waktu Kerja"
                : "Harga Non-Katalog Lengkap — Kunci Persetujuan Terbuka"}
            </Heading>
          </Flex>
          <StatusBadge
            variant={isLocked ? "LOCKED" : "SAFE"}
            label={isLocked ? "Terkunci" : "Siap Disetujui"}
            size="sm"
          />
        </Flex>

        <Text fontSize="12px" color={isLocked ? "status.danger.fg" : "status.safe.fg"}>
          {isLocked
            ? "Tombol Approve dan Edit & Approve dinonaktifkan sampai seluruh item di luar katalog memiliki harga jual, estimasi modal, dan menit pembuatan."
            : "Seluruh item non-katalog sudah dilengkapi. Anda dapat melanjutkan persetujuan."}
        </Text>

        <Stack gap={3}>
          {nonCatalogItems.map((item) => {
            const draft = drafts[item.id] ?? {
              unitPrice: "",
              unitCostOverride: "",
              craftMinutesOverride: "",
              saveToCatalog: false,
            }
            return (
              <Box
                key={item.id}
                p={3.5}
                borderRadius="14px"
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.subtle"
              >
                <Stack gap={3}>
                  <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                    <Text fontSize="13px" fontWeight="700" color="fg.default">
                      {item.customItemName ?? "Item Custom Non-Katalog"}
                    </Text>
                    <Text fontSize="12px" color="fg.muted">
                      {item.qtyPacks} pack · {item.color ?? "netral"}
                    </Text>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, sm: 3 }} gap={2.5}>
                    <Field.Root required>
                      <Field.Label fontSize="11px" fontWeight="600">
                        Harga Jual (Rp)
                      </Field.Label>
                      <Input
                        type="number"
                        min={1}
                        step="500"
                        minH="44px"
                        borderRadius="10px"
                        className="tabular-nums"
                        placeholder="Mis. 25000"
                        value={draft.unitPrice}
                        onChange={(e) =>
                          onChange(item.id, { unitPrice: e.target.value })
                        }
                      />
                    </Field.Root>

                    <Field.Root required>
                      <Field.Label fontSize="11px" fontWeight="600">
                        Estimasi Modal (Rp)
                      </Field.Label>
                      <Input
                        type="number"
                        min={1}
                        step="500"
                        minH="44px"
                        borderRadius="10px"
                        className="tabular-nums"
                        placeholder="Mis. 12000"
                        value={draft.unitCostOverride}
                        onChange={(e) =>
                          onChange(item.id, { unitCostOverride: e.target.value })
                        }
                      />
                    </Field.Root>

                    <Field.Root required>
                      <Field.Label fontSize="11px" fontWeight="600">
                        Menit Pembuatan
                      </Field.Label>
                      <Input
                        type="number"
                        min={1}
                        step="5"
                        minH="44px"
                        borderRadius="10px"
                        className="tabular-nums"
                        placeholder="Mis. 30"
                        value={draft.craftMinutesOverride}
                        onChange={(e) =>
                          onChange(item.id, { craftMinutesOverride: e.target.value })
                        }
                      />
                    </Field.Root>
                  </SimpleGrid>

                  <Checkbox.Root
                    checked={draft.saveToCatalog}
                    onCheckedChange={(details) =>
                      onChange(item.id, {
                        saveToCatalog: Boolean(details.checked),
                      })
                    }
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control />
                    <Checkbox.Label fontSize="12px" color="fg.muted">
                      Simpan item ini ke katalog toko untuk pesanan berikutnya
                    </Checkbox.Label>
                  </Checkbox.Root>
                </Stack>
              </Box>
            )
          })}
        </Stack>
      </Stack>
    </MotionBox>
  )
}
