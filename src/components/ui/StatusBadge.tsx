import { Badge, Flex, Text } from "@chakra-ui/react"
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Lock,
  MailCheck,
  MailWarning,
  XCircle,
  type LucideIcon,
} from "lucide-react"

export type StatusBadgeVariant =
  | "CONFIRMED"
  | "COMPLETED"
  | "IN_PRODUCTION"
  | "APPROVED"
  | "DONE"
  | "SAFE"
  | "PENDING_APPROVAL"
  | "WARNING"
  | "LOW_STOCK"
  | "DP"
  | "LOCKED"
  | "REJECTED"
  | "FAILED"
  | "OUT_OF_STOCK"
  | "UNPAID"
  | "PAID"
  | "ANALYZING"
  | "RUNNING"
  | "EMAIL_SENT"
  | "EMAIL_FAILED"
  | "SKIPPED_NO_EMAIL"
  | "FAQ_CLOSED"

interface BadgeStyle {
  label: string
  bg: string
  color: string
  borderColor: string
  Icon: LucideIcon
}

const BADGE_MAP: Record<StatusBadgeVariant, BadgeStyle> = {
  CONFIRMED: {
    label: "Terkonfirmasi",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  COMPLETED: {
    label: "Selesai",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  IN_PRODUCTION: {
    label: "Sedang Dirangkai",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: Clock,
  },
  APPROVED: {
    label: "Disetujui",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  DONE: {
    label: "Selesai",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  SAFE: {
    label: "Aman",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  PAID: {
    label: "Lunas",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
  EMAIL_SENT: {
    label: "Email Terkirim",
    bg: "status.safe.bg",
    color: "status.safe.fg",
    borderColor: "border.subtle",
    Icon: MailCheck,
  },
  PENDING_APPROVAL: {
    label: "Menunggu Persetujuan",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    Icon: Clock,
  },
  WARNING: {
    label: "Perlu Dicek",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    Icon: AlertTriangle,
  },
  LOW_STOCK: {
    label: "Stok Menipis",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    Icon: AlertTriangle,
  },
  DP: {
    label: "DP",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    Icon: Clock,
  },
  UNPAID: {
    label: "Belum Bayar",
    bg: "status.warn.bg",
    color: "status.warn.fg",
    borderColor: "status.warn.border",
    Icon: Clock,
  },
  LOCKED: {
    label: "Terkunci · Non-Katalog",
    bg: "status.danger.bg",
    color: "status.danger.fg",
    borderColor: "status.danger.border",
    Icon: Lock,
  },
  REJECTED: {
    label: "Ditolak",
    bg: "status.danger.bg",
    color: "status.danger.fg",
    borderColor: "status.danger.border",
    Icon: XCircle,
  },
  FAILED: {
    label: "Gagal",
    bg: "status.danger.bg",
    color: "status.danger.fg",
    borderColor: "status.danger.border",
    Icon: XCircle,
  },
  OUT_OF_STOCK: {
    label: "Stok Habis",
    bg: "status.danger.bg",
    color: "status.danger.fg",
    borderColor: "status.danger.border",
    Icon: XCircle,
  },
  EMAIL_FAILED: {
    label: "Email Gagal",
    bg: "status.danger.bg",
    color: "status.danger.fg",
    borderColor: "status.danger.border",
    Icon: MailWarning,
  },
  ANALYZING: {
    label: "Menganalisis",
    bg: "bg.subtle",
    color: "fg.default",
    borderColor: "border.subtle",
    Icon: Cpu,
  },
  RUNNING: {
    label: "Berjalan",
    bg: "bg.subtle",
    color: "fg.default",
    borderColor: "border.subtle",
    Icon: Cpu,
  },
  SKIPPED_NO_EMAIL: {
    label: "Tanpa Email",
    bg: "bg.subtle",
    color: "fg.muted",
    borderColor: "border.subtle",
    Icon: MailWarning,
  },
  FAQ_CLOSED: {
    label: "Dijawab · Info",
    bg: "bg.subtle",
    color: "fg.muted",
    borderColor: "border.subtle",
    Icon: CheckCircle2,
  },
}

export interface StatusBadgeProps {
  variant: StatusBadgeVariant
  label?: string
  size?: "sm" | "md"
}

export function StatusBadge({ variant, label, size = "sm" }: StatusBadgeProps) {
  const style = BADGE_MAP[variant]
  const Icon = style.Icon
  const isCompact = size === "sm"

  return (
    <Badge
      rounded="full"
      px={isCompact ? 2.5 : 3}
      py={isCompact ? 0.5 : 1}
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
        <Icon size={isCompact ? 12 : 14} strokeWidth={1.75} aria-hidden="true" />
        <Text as="span" fontSize={isCompact ? "12px" : "13px"} lineHeight="1.3">
          {label ?? style.label}
        </Text>
      </Flex>
    </Badge>
  )
}
