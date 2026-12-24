export type UserRole = "SELLER" | "DEMO"

export type MaterialCategory =
  | "WRAPPING"
  | "RIBBON"
  | "PIPEWIRE"
  | "YARN"
  | "ARTIFICIAL"
  | "ACCESSORY"

export type MaterialUnit = "lembar" | "meter" | "batang" | "gram" | "pcs"

export type CatalogItemType = "PACKAGE" | "CENTERPIECE" | "FILLER"
export type CraftType = "CROCHET" | "PIPEWIRE" | "ARTIFICIAL" | "MIXED"

export type OrderSource = "PUBLIC_LINK" | "WEB_PASTE" | "SIMULATOR" | "WEBHOOK_N8N"
export type OrderMode = "PACKAGE" | "CUSTOM_ITEM" | "CUSTOM_BUDGET"
export type PaymentStatus = "UNPAID" | "DP" | "PAID"
export type OrderStatus =
  | "ANALYZING"
  | "PENDING_APPROVAL"
  | "CONFIRMED"
  | "IN_PRODUCTION"
  | "COMPLETED"
  | "REJECTED"

export type EmailStatus = "PENDING" | "SENT" | "FAILED" | "SKIPPED_NO_EMAIL"
export type AgentRunStatus =
  | "ANALYZING"
  | "FAQ_CLOSED"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "EDITED_APPROVED"
  | "REJECTED"
  | "FAILED"

export type RestockStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED"
export type LedgerEntryType = "REVENUE" | "COGS_HPP" | "RESTOCK_EXPENSE" | "OVERHEAD"
export type WarningSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"

export interface ApiErrorBody {
  ok: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export interface StoreDTO {
  id: string
  slug: string
  name: string
  isDemo: boolean
  dailyCapacityDefault: number
  dailyMinutesDefault: number
  targetMarginPct: number
  createdAt: string
}

export interface UserDTO {
  id: string
  storeId: string
  email: string
  name: string
  role: UserRole
  createdAt: string
}

export interface AuthSessionResponse {
  token: string
  user: UserDTO
  store: StoreDTO
}

export interface AuthMeResponse {
  user: UserDTO
  store: StoreDTO
}

export interface MaterialDTO {
  id: string
  storeId: string
  name: string
  category: MaterialCategory
  color: string
  unit: MaterialUnit
  stockQty: number
  minStock: number
  unitCost: number
  updatedAt: string
}

export interface BomRecipeItem {
  materialId: string
  qtyNeeded: number
}

export interface CatalogItemDTO {
  id: string
  storeId: string
  name: string
  itemType: CatalogItemType
  craftType: CraftType
  sellingPrice: number
  stemsPerPack: number
  craftMinutes: number
  bomRecipe: BomRecipeItem[]
  imageUrl: string | null
  isActive: boolean
}

export interface OrderItemDTO {
  id: string
  orderId: string
  catalogItemId: string | null
  customItemName: string | null
  color: string | null
  craftType: CraftType | null
  qtyPacks: number
  unitPrice: number
  unitCostOverride: number | null
  craftMinutesOverride: number | null
  isNonCatalog: boolean
}

export interface OrderDTO {
  id: string
  storeId: string
  orderCode: string
  source: OrderSource
  customerName: string
  customerEmail: string | null
  customerContact: string | null
  orderMode: OrderMode
  rawChatText: string
  wrappingColor: string | null
  cardText: string | null
  pickupDatetime: string
  serviceFee: number
  overheadFee: number
  totalPrice: number
  estimatedHpp: number
  estimatedProfit: number
  paymentStatus: PaymentStatus
  status: OrderStatus
  invoicePdfUrl: string | null
  paymentUrl?: string | null
  emailStatus: EmailStatus
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

export interface AgentStepLogDTO {
  stage: "TRIAGE" | "ORCHESTRATOR" | "TOOL" | "COMPOSER"
  model?: string
  toolName?: string
  input?: unknown
  output?: unknown
  durationMs: number
  status: "RUNNING" | "DONE" | "WARNING" | "LOCKED" | "FAILED"
}

export interface AgentWarningDTO {
  code: string
  severity: WarningSeverity
  message: string
}

export interface AgentRunDTO {
  id: string
  storeId: string
  orderId: string | null
  status: AgentRunStatus
  intent: Record<string, unknown>
  stepsLog: AgentStepLogDTO[]
  proposedComposition: Record<string, unknown>
  proposedReply: string | null
  warnings: AgentWarningDTO[]
  reviewedAt: string | null
  createdAt: string
}

export interface ProductionSlotDTO {
  id: string
  storeId: string
  slotDate: string
  maxBouquets: number
  bookedBouquets: number
  maxCraftMinutes: number
  bookedMinutes: number
  notes: string | null
}

export interface OrderDetailResponse {
  order: OrderDTO
  items: OrderItemDTO[]
  agentRun: AgentRunDTO | null
  slotStatus: ProductionSlotDTO | null
}

export interface ChatIntakeRequest {
  source: OrderSource
  storeSlug?: string
  customerName?: string
  customerEmail?: string
  customerContact?: string
  rawMessage: string
  pickupDatetime?: string
}

export interface ChatIntakeResponse {
  classification: "ORDER_REQUEST" | "FAQ_GREETING"
  orderId?: string
  agentRunId: string
  status: AgentRunStatus
  steps: AgentStepLogDTO[]
  warnings: AgentWarningDTO[]
  proposedReply: string
}

export interface NonCatalogPricingInput {
  orderItemId: string
  unitPrice: number
  unitCostOverride: number
  craftMinutesOverride: number
  saveToCatalog?: boolean
}

export interface ApproveOrderRequest {
  decision: "APPROVED" | "EDITED_APPROVED"
  finalServiceFee: number
  finalTotalPrice: number
  customerEmail?: string
  nonCatalogPricing?: NonCatalogPricingInput[]
  finalReply: string
  paymentStatus: PaymentStatus
}

export interface ApproveOrderResponse {
  order: OrderDTO
  invoicePdfUrl: string | null
  paymentUrl?: string | null
  emailStatus: EmailStatus
  restockDraft?: RestockDraftDTO | null
}

export interface RejectOrderRequest {
  reason: string
  finalReply?: string
}

export interface RestockItemDTO {
  materialId: string
  name: string
  unit: MaterialUnit
  qtyToBuy: number
  unitCost: number
  subtotal: number
}

export interface RestockDraftDTO {
  id: string
  storeId: string
  sourceOrderId: string | null
  status: RestockStatus
  items: RestockItemDTO[]
  estimatedTotalCost: number
  aiSummary: string | null
  reviewedAt: string | null
  createdAt: string
}

export interface LedgerEntryDTO {
  id: string
  storeId: string
  orderId: string | null
  restockDraftId: string | null
  entryType: LedgerEntryType
  amount: number
  description: string
  createdAt: string
}

export interface LedgerSummaryResponse {
  revenue: number
  cogsHpp: number
  restockExpense: number
  netProfit: number
  entries: LedgerEntryDTO[]
  slots: ProductionSlotDTO[]
}

export interface PublicStoreResponse {
  store: Pick<StoreDTO, "id" | "slug" | "name">
  catalogSummary: Pick<
    CatalogItemDTO,
    "id" | "name" | "itemType" | "craftType" | "sellingPrice" | "stemsPerPack" | "imageUrl"
  >[]
}

export interface PublicOrderRequest {
  customerName: string
  customerEmail?: string
  customerContact?: string
  pickupDatetime: string
  rawMessage: string
}

export interface PublicOrderResponse {
  orderCode: string
  status: "PENDING_APPROVAL" | "ANALYZING"
  agentRunId: string
}

export interface PublicPaymentDetailResponse {
  orderCode: string
  storeName: string
  storeSlug?: string
  customerName: string
  pickupDatetime: string
  totalPrice: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentUrl: string
  isDemoSimulation: boolean
}

export interface ConfirmPaymentResponse {
  orderCode: string
  paymentStatus: "PAID"
  alreadyPaid: boolean
  paidAt: string
}
