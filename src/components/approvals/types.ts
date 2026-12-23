import type {
  AgentRunDTO,
  CatalogItemDTO,
  NonCatalogPricingInput,
  OrderDTO,
  OrderItemDTO,
  PaymentStatus,
  ProductionSlotDTO,
} from "../../api/types"

export type NonCatalogDraftMap = Record<
  string,
  {
    unitPrice: string
    unitCostOverride: string
    craftMinutesOverride: string
    saveToCatalog: boolean
  }
>

export interface ApprovalPricingSummary {
  totalPrice: number
  serviceFee: number
  estimatedHpp: number
  estimatedProfit: number
  marginPct: number
  wrappingLembar: number
  ribbonMeters: number
  craftMinutesTotal: number
  stockReadyPct: number
  slotUsedPct: number
  targetMarginPct: number
}

export interface DecisionCardProps {
  order: OrderDTO
  items: OrderItemDTO[]
  catalogById: Record<string, CatalogItemDTO>
  agentRun: AgentRunDTO | null
  slotStatus: ProductionSlotDTO | null
  pricing: ApprovalPricingSummary
  nonCatalogDrafts: NonCatalogDraftMap
  isLocked: boolean
  onNonCatalogChange: (
    orderItemId: string,
    patch: Partial<NonCatalogDraftMap[string]>
  ) => void
  onOpenReasoningLog?: () => void
}

export interface NonCatalogPricingBoxProps {
  items: OrderItemDTO[]
  drafts: NonCatalogDraftMap
  isLocked: boolean
  onChange: (
    orderItemId: string,
    patch: Partial<NonCatalogDraftMap[string]>
  ) => void
}

export interface ReplyDraftEditorProps {
  value: string
  customerEmail: string
  paymentStatus: PaymentStatus
  serviceFee: number
  totalPrice: number
  onChangeReply: (next: string) => void
  onChangeEmail: (next: string) => void
  onChangePaymentStatus: (next: PaymentStatus) => void
  onChangeServiceFee: (next: number) => void
  onChangeTotalPrice: (next: number) => void
  disabled?: boolean
}

export type NonCatalogPayloadBuilder = (
  items: OrderItemDTO[],
  drafts: NonCatalogDraftMap
) => NonCatalogPricingInput[]
