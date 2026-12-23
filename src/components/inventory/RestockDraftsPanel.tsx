import {
  Box,
  Button,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from "@chakra-ui/react"
import { CheckCircle2, ShoppingBag, Sparkles, XCircle } from "lucide-react"
import { useState } from "react"
import type { RestockDraftDTO } from "../../api/types"
import { formatDateTimeID, formatRupiah } from "../../utils/format"
import { EmptyStateCard } from "../ui/EmptyStateCard"
import { StatusBadge } from "../ui/StatusBadge"
import type { RestockDraftsPanelProps } from "./types"

type DraftEdits = Record<string, Record<string, { qtyToBuy: string; unitCost: string }>>

export function RestockDraftsPanel({
  drafts,
  isLoading,
  processingId,
  onApprove,
  onReject,
}: RestockDraftsPanelProps) {
  const [edits, setEdits] = useState<DraftEdits>({})

  const getRowEdit = (draft: RestockDraftDTO, materialId: string, qty: number, cost: number) => {
    const existing = edits[draft.id]?.[materialId]
    return {
      qtyToBuy: existing?.qtyToBuy ?? String(qty),
      unitCost: existing?.unitCost ?? String(cost),
    }
  }

  const updateRowEdit = (
    draftId: string,
    materialId: string,
    patch: Partial<{ qtyToBuy: string; unitCost: string }>,
    fallback: { qtyToBuy: string; unitCost: string }
  ) => {
    setEdits((prev) => ({
      ...prev,
      [draftId]: {
        ...(prev[draftId] ?? {}),
        [materialId]: {
          qtyToBuy: patch.qtyToBuy ?? fallback.qtyToBuy,
          unitCost: patch.unitCost ?? fallback.unitCost,
        },
      },
    }))
  }

  if (isLoading) {
    return (
      <Stack gap={3}>
        {[1, 2].map((i) => (
          <Skeleton key={i} height="180px" borderRadius="22px" />
        ))}
      </Stack>
    )
  }

  if (drafts.length === 0) {
    return (
      <EmptyStateCard
        icon={ShoppingBag}
        title="Belum ada draf restock AI"
        description="Saat persetujuan pesanan membuat stok bahan baku turun di bawah batas minimum, agen AI akan menyiapkan draf belanja restock di sini."
      />
    )
  }

  return (
    <Stack gap={4}>
      {drafts.map((draft) => {
        const isPending = draft.status === "PENDING_APPROVAL"
        const isBusy = processingId === draft.id

        const computedItems = draft.items.map((item) => {
          const edit = getRowEdit(draft, item.materialId, item.qtyToBuy, item.unitCost)
          const qty = Math.max(0, Number(edit.qtyToBuy) || 0)
          const cost = Math.max(0, Number(edit.unitCost) || 0)
          return {
            ...item,
            edit,
            qty,
            cost,
            subtotal: Math.round(qty * cost),
          }
        })
        const computedTotal = computedItems.reduce((sum, i) => sum + i.subtotal, 0)

        return (
          <Box
            key={draft.id}
            className="glass-dash-pane"
            borderRadius="22px"
            p={{ base: 4, md: 5 }}
          >
            <Stack gap={4}>
              <Flex align="flex-start" justify="space-between" gap={3} wrap="wrap">
                <Stack gap={1} minW={0}>
                  <Flex align="center" gap={2} wrap="wrap">
                    <Heading as="h3" fontSize="15px" fontWeight="700" color="fg.default">
                      Draf Restock #{draft.id.slice(-6).toUpperCase()}
                    </Heading>
                    <StatusBadge variant={draft.status} size="sm" />
                  </Flex>
                  <Text fontSize="12px" color="fg.muted">
                    Dibuat {formatDateTimeID(draft.createdAt)}
                  </Text>
                </Stack>

                <Stack gap={0} textAlign={{ base: "left", sm: "right" }}>
                  <Text fontSize="11px" color="fg.muted" fontWeight="600">
                    Estimasi Total Belanja
                  </Text>
                  <Text
                    fontSize="18px"
                    fontWeight="700"
                    color="fg.default"
                    className="tabular-nums"
                  >
                    {formatRupiah(isPending ? computedTotal : draft.estimatedTotalCost)}
                  </Text>
                </Stack>
              </Flex>

              {draft.aiSummary && (
                <Flex
                  gap={2.5}
                  p={3}
                  borderRadius="14px"
                  bg="status.warn.bg"
                  color="status.warn.fg"
                  borderWidth="1px"
                  borderColor="status.warn.border"
                  align="flex-start"
                >
                  <Sparkles
                    size={16}
                    strokeWidth={1.75}
                    style={{ flexShrink: 0, marginTop: 2 }}
                    aria-hidden="true"
                  />
                  <Text fontSize="12px" lineHeight="1.5">
                    {draft.aiSummary}
                  </Text>
                </Flex>
              )}

              <Stack gap={2.5}>
                {computedItems.map((item) => (
                  <Flex
                    key={item.materialId}
                    direction={{ base: "column", sm: "row" }}
                    align={{ base: "stretch", sm: "center" }}
                    justify="space-between"
                    gap={3}
                    p={3}
                    borderRadius="14px"
                    bg="bg.surface"
                    borderWidth="1px"
                    borderColor="border.subtle"
                  >
                    <Stack gap={0} minW={0} flex="1">
                      <Text fontSize="13px" fontWeight="700" color="fg.default">
                        {item.name}
                      </Text>
                      <Text fontSize="12px" color="fg.muted">
                        Satuan: {item.unit}
                      </Text>
                    </Stack>

                    <SimpleGrid
                      columns={{ base: 2, sm: 3 }}
                      gap={2.5}
                      alignItems="end"
                      w={{ base: "full", sm: "auto" }}
                    >
                      <Stack gap={0.5} minW={{ sm: "86px" }}>
                        <Text fontSize="11px" color="fg.muted">
                          Jumlah beli
                        </Text>
                        <Input
                          type="number"
                          min={0}
                          step={item.unit === "lembar" || item.unit === "meter" ? "0.5" : "1"}
                          minH="44px"
                          borderRadius="10px"
                          className="tabular-nums"
                          disabled={!isPending || isBusy}
                          value={item.edit.qtyToBuy}
                          onChange={(e) =>
                            updateRowEdit(
                              draft.id,
                              item.materialId,
                              { qtyToBuy: e.target.value },
                              item.edit
                            )
                          }
                        />
                      </Stack>

                      <Stack gap={0.5} minW={{ sm: "110px" }}>
                        <Text fontSize="11px" color="fg.muted">
                          Harga / {item.unit}
                        </Text>
                        <Input
                          type="number"
                          min={0}
                          step="100"
                          minH="44px"
                          borderRadius="10px"
                          className="tabular-nums"
                          disabled={!isPending || isBusy}
                          value={item.edit.unitCost}
                          onChange={(e) =>
                            updateRowEdit(
                              draft.id,
                              item.materialId,
                              { unitCost: e.target.value },
                              item.edit
                            )
                          }
                        />
                      </Stack>

                      <Stack
                        gap={0.5}
                        gridColumn={{ base: "span 2", sm: "auto" }}
                        minW={{ sm: "94px" }}
                        textAlign={{ base: "left", sm: "right" }}
                      >
                        <Text fontSize="11px" color="fg.muted">
                          Subtotal
                        </Text>
                        <Text
                          fontSize="13px"
                          fontWeight="700"
                          color="fg.default"
                          className="tabular-nums"
                          py={{ base: 0.5, sm: 2 }}
                        >
                          {formatRupiah(item.subtotal)}
                        </Text>
                      </Stack>
                    </SimpleGrid>
                  </Flex>
                ))}
              </Stack>

              {isPending && (
                <Flex
                  justify={{ base: "stretch", sm: "flex-end" }}
                  gap={2.5}
                  wrap="wrap"
                  pt={1}
                >
                  <Button
                    type="button"
                    flex={{ base: 1, sm: "none" }}
                    minH="44px"
                    px={4}
                    rounded="full"
                    variant="plain"
                    bg="status.danger.bg"
                    color="status.danger.fg"
                    borderWidth="1px"
                    borderColor="status.danger.border"
                    disabled={isBusy}
                    onClick={() => void onReject(draft.id)}
                  >
                    <Flex align="center" justify="center" gap={1.5}>
                      <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                      <Text as="span" fontSize="13px" fontWeight="600">
                        Tolak Draf
                      </Text>
                    </Flex>
                  </Button>
                  <Button
                    type="button"
                    flex={{ base: 1, sm: "none" }}
                    minH="44px"
                    px={5}
                    rounded="full"
                    variant="plain"
                    className="btn-botanical-cta"
                    loading={isBusy}
                    disabled={isBusy || computedTotal <= 0}
                    onClick={() =>
                      void onApprove(draft.id, {
                        items: computedItems.map((i) => ({
                          materialId: i.materialId,
                          qtyToBuy: i.qty,
                          unitCost: i.cost,
                        })),
                      })
                    }
                  >
                    <Flex align="center" justify="center" gap={1.5}>
                      <CheckCircle2 size={15} strokeWidth={2} aria-hidden="true" />
                      <Text as="span" fontSize="13px" fontWeight="700">
                        Setujui Restock
                      </Text>
                    </Flex>
                  </Button>
                </Flex>
              )}
            </Stack>
          </Box>
        )
      })}
    </Stack>
  )
}
