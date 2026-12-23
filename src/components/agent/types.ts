import type {
  AgentRunStatus,
  AgentStepLogDTO,
  AgentWarningDTO,
  OrderSource,
} from "../../api/types"

export interface SimulatorPreset {
  id: "preset_budget_80k" | "preset_crochet_50k" | "preset_non_catalog"
  title: string
  subtitle: string
  tag: string
  tone: "safe" | "warn" | "danger"
  customerName: string
  customerEmail: string
  customerContact: string
  pickupOffsetDays: number
  pickupTime: string
  rawMessage: string
  source: OrderSource
}

export interface AgentReasoningLogPanelProps {
  steps: AgentStepLogDTO[]
  status?: AgentRunStatus | "IDLE" | "ERROR"
  warnings?: AgentWarningDTO[]
  proposedReply?: string | null
  orderId?: string | null
  errorMessage?: string | null
  isRunning?: boolean
  onRetry?: () => void
  onReviewOrder?: (orderId: string) => void
  compact?: boolean
}

export interface LogStepItemProps {
  step: AgentStepLogDTO
  index: number
  isLast: boolean
}
