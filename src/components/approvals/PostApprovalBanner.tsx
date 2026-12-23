import { Box, Button, Flex, Text } from "@chakra-ui/react"
import { Download, MailCheck, MailWarning, RefreshCw } from "lucide-react"
import type { EmailStatus } from "../../api/types"
import { StatusBadge } from "../ui/StatusBadge"

export interface PostApprovalBannerProps {
  emailStatus: EmailStatus
  isResending: boolean
  onDownloadPdf: () => void
  onResendEmail: () => void
}

export function PostApprovalBanner({
  emailStatus,
  isResending,
  onDownloadPdf,
  onResendEmail,
}: PostApprovalBannerProps) {
  return (
    <Box className="glass-dash-pane" borderRadius="22px" p={4}>
      <Flex
        align={{ base: "flex-start", sm: "center" }}
        justify="space-between"
        gap={3}
        wrap="wrap"
      >
        <Flex align="center" gap={2.5} wrap="wrap">
          {emailStatus === "SENT" ? (
            <MailCheck size={18} strokeWidth={1.75} color="#4A5A35" aria-hidden="true" />
          ) : (
            <MailWarning size={18} strokeWidth={1.75} color="#8E5252" aria-hidden="true" />
          )}
          <StatusBadge
            variant={
              emailStatus === "SENT"
                ? "EMAIL_SENT"
                : emailStatus === "FAILED"
                  ? "EMAIL_FAILED"
                  : "SKIPPED_NO_EMAIL"
            }
          />
          <Text fontSize="12px" color="fg.muted">
            {emailStatus === "FAILED"
              ? "Order tetap CONFIRMED. Anda dapat mengirim ulang email atau menyalin draf."
              : "Bukti pengambilan PDF siap diunduh."}
          </Text>
        </Flex>

        <Flex gap={2} wrap="wrap">
          <Button
            type="button"
            size="sm"
            minH="42px"
            px={4}
            rounded="full"
            variant="plain"
            className="glass-dash-chip"
            onClick={onDownloadPdf}
          >
            <Flex align="center" gap={1.5}>
              <Download size={14} strokeWidth={1.75} aria-hidden="true" />
              <Text as="span" fontSize="12px" fontWeight="700">
                Unduh Nota PDF
              </Text>
            </Flex>
          </Button>

          {emailStatus === "FAILED" && (
            <Button
              type="button"
              size="sm"
              minH="42px"
              px={4}
              rounded="full"
              variant="plain"
              bg="status.danger.bg"
              color="status.danger.fg"
              borderWidth="1px"
              borderColor="status.danger.border"
              loading={isResending}
              onClick={onResendEmail}
            >
              <Flex align="center" gap={1.5}>
                <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
                <Text as="span" fontSize="12px" fontWeight="700">
                  Kirim Ulang Email
                </Text>
              </Flex>
            </Button>
          )}
        </Flex>
      </Flex>
    </Box>
  )
}
