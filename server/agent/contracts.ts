import type { BouquetSize } from "../../shared/constants"
import type {
  CatalogItemType,
  CraftType,
  MaterialCategory,
  MaterialUnit,
  OrderMode,
  WarningSeverity,
} from "../../shared/schemas"

export type AgentStage = "triage" | "orchestrator" | "composer"

export type AgentLogStage = "TRIAGE" | "ORCHESTRATOR" | "TOOL" | "COMPOSER"

export type AgentStepStatus = "RUNNING" | "DONE" | "WARNING" | "LOCKED" | "FAILED"

export interface AgentTelemetry {
  stage: AgentStage
  model: string
  usedFallback: boolean
  durationMs: number
  attempts: number
  primaryErrorCode?: string
}

/**
 * Matches frontend `AgentStepLogDTO` in `src/api/types.ts` so backend
 * reasoning logs render directly inside Hana's `AgentReasoningLogPanel`.
 */
export interface AgentStepLog {
  stage: AgentLogStage
  model?: string
  toolName?: string
  input?: unknown
  output?: unknown
  durationMs: number
  status: AgentStepStatus
}

export interface AgentWarning {
  code: string
  severity: WarningSeverity
  message: string
  suggestion?: string
}

export type TriageClassification = "ORDER_REQUEST" | "FAQ_GREETING"

export interface TriageResult {
  classification: TriageClassification
  confidence: number
  detectedIntent: string
  reason: string
  isUrgent?: boolean
}

export interface AgentCatalogItem {
  id: string
  name: string
  itemType: CatalogItemType
  craftType: CraftType
  sellingPrice: number
  stemsPerPack: number
  craftMinutes: number
  bomRecipe: Array<{ materialId: string; qtyNeeded: number }>
  isActive: boolean
}

export interface AgentMaterial {
  id: string
  name: string
  category: MaterialCategory
  color: string
  unit: MaterialUnit
  stockQty: number
  minStock: number
  unitCost: number
}

export interface AgentSlotStatus {
  slotDate: string
  maxBouquets: number
  bookedBouquets: number
  maxCraftMinutes: number
  bookedMinutes: number
  availableBouquets: number
  availableMinutes: number
  isAvailable: boolean
}

export interface DomainBouquetRequestItem {
  catalogItemId: string | null
  customItemName?: string
  color?: string
  craftType?: CraftType
  qtyPacks: number
  isNonCatalog: boolean
}

export interface DomainEvaluationInput {
  orderMode: OrderMode
  bouquetSize: BouquetSize
  budgetMax?: number
  wrappingColor?: string
  items: DomainBouquetRequestItem[]
  pickupDatetime?: string
}

export interface DomainEvaluationResult {
  bouquetSize: BouquetSize
  wrappingSheetsNeeded: number
  ribbonMetersNeeded: number
  serviceFee: number
  serviceMaterialCost: number
  serviceLaborValue: number
  overheadFee: number
  estimatedHpp: number
  totalPrice: number
  estimatedProfit: number
  marginPct: number
  totalCraftMinutes: number
  hasNonCatalogLock: boolean
  stockShortages: Array<{
    materialId: string
    materialName: string
    neededQty: number
    availableQty: number
    unit: MaterialUnit
  }>
  warnings: AgentWarning[]
}

export interface ApprovalCheckpointInput {
  /** Optional pre-created ANALYZING order to update in place (async public checkout). */
  existingCheckpoint?: {
    orderId: string
    orderCode: string
    agentRunId: string
  }
  storeId: string
  orderMode: OrderMode
  source: "PUBLIC_LINK" | "WEB_PASTE" | "SIMULATOR" | "WEBHOOK_N8N"
  customerName: string
  customerEmail?: string
  customerContact?: string
  rawChatText: string
  wrappingColor?: string
  cardText?: string
  pickupDatetime: string
  items: DomainBouquetRequestItem[]
  evaluation: DomainEvaluationResult
  proposedReply: string
  intent: TriageResult
  stepsLog: AgentStepLog[]
  warnings: AgentWarning[]
}

export interface ApprovalCheckpointResult {
  orderId: string
  orderCode: string
  agentRunId: string
  status: "PENDING_APPROVAL"
}

/**
 * Dependency injection boundary between the AI agent pipeline and data/domain layers.
 * Implemented by `server/stubs/mockDeps.ts` during parallel dev and swapped to
 * Oscar's Turso-backed `server/services/agentDeps.ts` at integration.
 */
export interface AgentToolDeps {
  getStoreProfile(storeId: string): Promise<{
    id: string
    slug: string
    name: string
    targetMarginPct: number
    dailyCapacityDefault: number
    dailyMinutesDefault: number
  }>
  getCatalog(storeId: string): Promise<AgentCatalogItem[]>
  getMaterials(storeId: string): Promise<AgentMaterial[]>
  getSlot(storeId: string, slotDate: string): Promise<AgentSlotStatus>
  runDomainRules(
    storeId: string,
    input: DomainEvaluationInput
  ): Promise<DomainEvaluationResult>
  findSubstitutions(
    storeId: string,
    missingMaterialId: string
  ): Promise<AgentMaterial[]>
  saveOrderCheckpoint(
    input: ApprovalCheckpointInput
  ): Promise<ApprovalCheckpointResult>
}
