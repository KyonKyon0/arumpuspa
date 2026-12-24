import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Skeleton,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import {
  ArrowDownRight,
  ArrowUpRight,
  Copy,
  Download,
  QrCode,
  ReceiptText,
  Send,
  ShoppingBag,
  Wrench,
  type LucideIcon,
} from "lucide-react"
import type { LedgerEntryDTO, LedgerEntryType, OrderDTO } from "../../api/types"
import { StatusBadge, type StatusBadgeVariant } from "../../components/ui/StatusBadge"
import { formatDateTimeID, formatRupiah } from "../../utils/format"

interface EntryTypeStyle {
  label: string
  bg: string
  color: string
  borderColor: string
  sign: "+" | "-"
  amountColor: string
  Icon: LucideIcon
}

const ENTRY_TYPE_MAP: Record<LedgerEntryType, EntryTypeStyle> = {
  REVENUE: {
    label: "Omzet",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    sign: "+",
    amountColor: "status.safe.fg",
    Icon: ArrowUpRight,
  },
  COGS_HPP: {
    label: "HPP Bahan",
    bg: "bg.subtle",
    color: "fg.default",
    borderColor: "border.subtle",
    sign: "-",
    amountColor: "fg.default",
    Icon: ArrowDownRight,
  },
  RESTOCK_EXPENSE: {
    label: "Restock",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    sign: "-",
    amountColor: "status.warn.fg",
    Icon: ShoppingBag,
  },
  OVERHEAD: {
    label: "Overhead",
    bg: "bg.subtle",
    color: "fg.muted",
    borderColor: "border.subtle",
    sign: "-",
    amountColor: "fg.muted",
    Icon: Wrench,
  },
}

function EntryTypeBadge({ entryType }: { entryType: LedgerEntryType }) {
  const style = ENTRY_TYPE_MAP[entryType]
  const Icon = style.Icon
  return (
    <Badge
      rounded="full"
      px={2.5}
      py={0.5}
      bg={style.bg}
      color={style.color}
      borderWidth="1px"
      borderColor={style.borderColor}
      textTransform="none"
      letterSpacing="0"
      fontWeight="600"
      whiteSpace="nowrap"
    >
      <Flex align="center" gap={1.5}>
        <Icon size={12} strokeWidth={1.75} aria-hidden="true" />
        <Text as="span" fontSize="12px">
          {style.label}
        </Text>
      </Flex>
    </Badge>
  )
}

function emailBadgeVariant(order: OrderDTO): StatusBadgeVariant {
  if (order.emailStatus === "SENT") return "EMAIL_SENT"
  if (order.emailStatus === "FAILED") return "EMAIL_FAILED"
  if (order.emailStatus === "SKIPPED_NO_EMAIL") return "SKIPPED_NO_EMAIL"
  return "PENDING_APPROVAL"
}

export interface LedgerEntriesTableProps {
  entries: LedgerEntryDTO[]
  orderById?: Record<string, OrderDTO>
  isLoading?: boolean
  onDownloadInvoice?: (orderId: string) => void
  onResendEmail?: (orderId: string) => void
  onOpenPaymentLink?: (order: OrderDTO) => void
  onCopyPaymentLink?: (order: OrderDTO) => void
  resendingOrderId?: string | null
}

export function LedgerEntriesTable({
  entries,
  orderById,
  isLoading = false,
  onDownloadInvoice,
  onResendEmail,
  onOpenPaymentLink,
  onCopyPaymentLink,
  resendingOrderId = null,
}: LedgerEntriesTableProps) {
  if (isLoading) {
    return (
      <Stack gap={3}>
        {[0, 1, 2].map((idx) => (
          <Skeleton key={idx} h="64px" borderRadius="card" />
        ))}
      </Stack>
    )
  }

  if (entries.length === 0) {
    return (
      <Card.Root
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderRadius="card"
        boxShadow="soft"
        p={{ base: 6, md: 8 }}
      >
        <Stack align="center" textAlign="center" gap={2.5}>
          <Flex
            w="48px"
            h="48px"
            align="center"
            justify="center"
            borderRadius="pill"
            bg="bg.subtle"
            color="fg.muted"
            borderWidth="1px"
            borderColor="border.subtle"
          >
            <ReceiptText size={22} strokeWidth={1.75} aria-hidden="true" />
          </Flex>
          <Text fontSize="15px" fontWeight="700" color="fg.default">
            Belum ada catatan pembukuan
          </Text>
          <Text fontSize="13px" color="fg.muted" maxW="42ch">
            Entri omzet, HPP bahan, dan belanja restock akan muncul otomatis setelah pesanan atau
            draf restock disetujui.
          </Text>
        </Stack>
      </Card.Root>
    )
  }

  const renderOrderActions = (entry: LedgerEntryDTO) => {
    if (!entry.orderId || !orderById) return null
    const order = orderById[entry.orderId]
    if (!order || entry.entryType !== "REVENUE") return null

    const canDownload = Boolean(onDownloadInvoice)
    const canResend = Boolean(onResendEmail && order.emailStatus === "FAILED")
    const canPayLink =
      order.paymentStatus !== "PAID" &&
      (order.status === "CONFIRMED" ||
        order.status === "IN_PRODUCTION" ||
        order.status === "COMPLETED") &&
      Boolean(onOpenPaymentLink)
    const isResending = resendingOrderId === order.id

    return (
      <Flex align="center" gap={1.5} wrap="wrap" justify={{ base: "flex-start", md: "flex-end" }}>
        {canPayLink && (
          <>
            <Button
              type="button"
              size="sm"
              minH={{ base: "44px", md: "34px" }}
              px={{ base: 3.5, md: 2.5 }}
              rounded="full"
              bg="status.safe.bg"
              color="status.safe.fg"
              borderWidth="1px"
              borderColor="garden.sage"
              onClick={() => onOpenPaymentLink?.(order)}
            >
              <Flex align="center" gap={1}>
                <QrCode size={13} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="11.5px" fontWeight="700" whiteSpace="nowrap">
                  Link Bayar
                </Text>
              </Flex>
            </Button>
            {onCopyPaymentLink && (
              <Button
                type="button"
                size="sm"
                minW={{ base: "44px", md: "34px" }}
                minH={{ base: "44px", md: "34px" }}
                p={0}
                rounded="full"
                variant="outline"
                borderColor="border.subtle"
                color="fg.muted"
                aria-label={`Salin link bayar ${order.orderCode}`}
                onClick={() => onCopyPaymentLink(order)}
              >
                <Copy size={13} strokeWidth={1.75} aria-hidden="true" />
              </Button>
            )}
          </>
        )}
        {canDownload && (
          <Button
            type="button"
            size="sm"
            minH={{ base: "44px", md: "34px" }}
            px={{ base: 3.5, md: 2.5 }}
            rounded="full"
            variant="outline"
            borderColor="border.subtle"
            color="fg.default"
            onClick={() => onDownloadInvoice?.(order.id)}
          >
            <Flex align="center" gap={1}>
              <Download size={13} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="11.5px" fontWeight="600" whiteSpace="nowrap">
                Nota PDF
              </Text>
            </Flex>
          </Button>
        )}
        {canResend && (
          <Button
            type="button"
            size="sm"
            minH={{ base: "44px", md: "34px" }}
            px={{ base: 3.5, md: 2.5 }}
            rounded="full"
            bg="status.danger.bg"
            color="status.danger.fg"
            borderWidth="1px"
            borderColor="status.danger.border"
            loading={isResending}
            disabled={isResending}
            onClick={() => onResendEmail?.(order.id)}
          >
            <Flex align="center" gap={1}>
              <Send size={13} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="11.5px" fontWeight="600" whiteSpace="nowrap">
                Kirim Ulang
              </Text>
            </Flex>
          </Button>
        )}
      </Flex>
    )
  }

  return (
    <Box>
      {/* Desktop Table (solid high-contrast surface per 05-design.md §2.5) */}
      <Card.Root
        display={{ base: "none", md: "block" }}
        bg="bg.surface"
        borderWidth="1px"
        borderColor="border.subtle"
        borderRadius="card"
        boxShadow="soft"
        overflow="hidden"
      >
        <Table.ScrollArea>
          <Table.Root size="sm">
            <Table.Header bg="bg.subtle">
              <Table.Row borderColor="border.subtle">
                <Table.ColumnHeader py={3} px={3} fontSize="12px" color="fg.muted">
                  Jenis
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3} px={3} fontSize="12px" color="fg.muted">
                  Transaksi &amp; Status
                </Table.ColumnHeader>
                <Table.ColumnHeader py={3} px={3} fontSize="12px" color="fg.muted" textAlign="right">
                  Nominal
                </Table.ColumnHeader>
                {orderById && (
                  <Table.ColumnHeader py={3} px={3} fontSize="12px" color="fg.muted" textAlign="right">
                    Aksi
                  </Table.ColumnHeader>
                )}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {entries.map((entry) => {
                const style = ENTRY_TYPE_MAP[entry.entryType]
                const order = entry.orderId && orderById ? orderById[entry.orderId] : undefined
                return (
                  <Table.Row
                    key={entry.id}
                    borderColor="border.subtle"
                    _hover={{ bg: "bg.subtle" }}
                  >
                    <Table.Cell py={3} px={3} whiteSpace="nowrap" verticalAlign="top">
                      <EntryTypeBadge entryType={entry.entryType} />
                    </Table.Cell>
                    <Table.Cell py={3} px={3} whiteSpace="normal">
                      <Stack gap={1}>
                        <Text fontSize="13px" fontWeight="600" color="fg.default" lineHeight="1.35">
                          {entry.description}
                        </Text>
                        <Flex align="center" gap={1.5} wrap="wrap">
                          <Text fontSize="11px" color="fg.muted" className="tabular-nums">
                            {formatDateTimeID(entry.createdAt)}
                          </Text>
                          {order && entry.entryType === "REVENUE" && (
                            <>
                              <Text fontSize="11px" color="fg.muted">·</Text>
                              <Text fontFamily="mono" fontSize="11px" color="fg.muted">
                                {order.orderCode}
                              </Text>
                              <StatusBadge variant={order.paymentStatus} size="sm" />
                              <StatusBadge
                                variant={emailBadgeVariant(order)}
                                size="sm"
                                label={
                                  order.emailStatus === "PENDING"
                                    ? "Email Menunggu"
                                    : undefined
                                }
                              />
                            </>
                          )}
                        </Flex>
                      </Stack>
                    </Table.Cell>
                    <Table.Cell
                      py={3}
                      px={3}
                      textAlign="right"
                      whiteSpace="nowrap"
                      fontSize="13px"
                      fontWeight="700"
                      color={style.amountColor}
                      className="tabular-nums"
                    >
                      {style.sign}
                      {formatRupiah(entry.amount)}
                    </Table.Cell>
                    {orderById && (
                      <Table.Cell py={3} px={3} textAlign="right">
                        {renderOrderActions(entry)}
                      </Table.Cell>
                    )}
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      </Card.Root>

      {/* Mobile Stacked Card Fallback (zero horizontal scroll at 375px) */}
      <Stack display={{ base: "flex", md: "none" }} gap={3}>
        {entries.map((entry) => {
          const style = ENTRY_TYPE_MAP[entry.entryType]
          const order = entry.orderId && orderById ? orderById[entry.orderId] : undefined
          const actions = renderOrderActions(entry)
          return (
            <Card.Root
              key={entry.id}
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              borderRadius="card"
              boxShadow="soft"
              p={4}
            >
              <Stack gap={2.5}>
                <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                  <EntryTypeBadge entryType={entry.entryType} />
                  <Text
                    fontSize="15px"
                    fontWeight="700"
                    color={style.amountColor}
                    className="tabular-nums"
                  >
                    {style.sign}
                    {formatRupiah(entry.amount)}
                  </Text>
                </Flex>

                <Text fontSize="13px" fontWeight="600" color="fg.default" lineHeight="1.45">
                  {entry.description}
                </Text>

                {order && entry.entryType === "REVENUE" && (
                  <Flex align="center" gap={2} wrap="wrap">
                    <Text fontFamily="mono" fontSize="11px" color="fg.muted">
                      {order.orderCode}
                    </Text>
                    <StatusBadge variant={order.paymentStatus} />
                    <StatusBadge
                      variant={emailBadgeVariant(order)}
                      label={order.emailStatus === "PENDING" ? "Email Menunggu" : undefined}
                    />
                  </Flex>
                )}

                <Text fontSize="12px" color="fg.muted" className="tabular-nums">
                  {formatDateTimeID(entry.createdAt)}
                </Text>

                {actions && <Box pt={1}>{actions}</Box>}
              </Stack>
            </Card.Root>
          )
        })}
      </Stack>
    </Box>
  )
}
