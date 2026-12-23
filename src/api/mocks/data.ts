import type {
  AgentRunDTO,
  LedgerEntryDTO,
  MaterialDTO,
  OrderDTO,
  OrderItemDTO,
  ProductionSlotDTO,
  RestockDraftDTO,
  StoreDTO,
  UserDTO,
} from "../types"

export { MOCK_CATALOG } from "./catalog"
import { MOCK_AGENT_RUN_FIXTURES } from "./agentRuns"
import { MOCK_RESTOCK_FIXTURES } from "./inventory"
import { MOCK_EXTRA_ORDER_ITEMS, MOCK_EXTRA_ORDERS } from "./orders"

const nowIso = "2026-12-21T10:00:00.000Z"

export const MOCK_STORE: StoreDTO = {
  id: "store_demo_01",
  slug: "arumpuspa-demo",
  name: "Arumpuspa",
  isDemo: true,
  dailyCapacityDefault: 5,
  dailyMinutesDefault: 240,
  targetMarginPct: 40,
  createdAt: nowIso,
}

export const MOCK_USER: UserDTO = {
  id: "user_demo_01",
  storeId: MOCK_STORE.id,
  email: "demo@arumpuspa.example",
  name: "Demo",
  role: "DEMO",
  createdAt: nowIso,
}

export const MOCK_MATERIALS: MaterialDTO[] = [
  {
    id: "mat_wrap_blue",
    storeId: MOCK_STORE.id,
    name: "Kertas Wrapping Cellophane Biru",
    category: "WRAPPING",
    color: "biru",
    unit: "lembar",
    stockQty: 3.5,
    minStock: 3,
    unitCost: 3000,
    updatedAt: nowIso,
  },
  {
    id: "mat_wrap_sage",
    storeId: MOCK_STORE.id,
    name: "Kertas Wrapping Sage",
    category: "WRAPPING",
    color: "sage",
    unit: "lembar",
    stockQty: 12,
    minStock: 4,
    unitCost: 3000,
    updatedAt: nowIso,
  },
  {
    id: "mat_ribbon_cream",
    storeId: MOCK_STORE.id,
    name: "Pita Satin Krem",
    category: "RIBBON",
    color: "krem",
    unit: "meter",
    stockQty: 8.5,
    minStock: 3,
    unitCost: 2000,
    updatedAt: nowIso,
  },
  {
    id: "mat_pipe_blue",
    storeId: MOCK_STORE.id,
    name: "Kawat Bulu Biru Pastel",
    category: "PIPEWIRE",
    color: "biru",
    unit: "batang",
    stockQty: 40,
    minStock: 15,
    unitCost: 700,
    updatedAt: nowIso,
  },
  {
    id: "mat_yarn_blush",
    storeId: MOCK_STORE.id,
    name: "Benang Crochet Blush",
    category: "YARN",
    color: "pink",
    unit: "gram",
    stockQty: 180,
    minStock: 60,
    unitCost: 300,
    updatedAt: nowIso,
  },
  {
    id: "mat_card_free",
    storeId: MOCK_STORE.id,
    name: "Kartu Ucapan Kraft",
    category: "ACCESSORY",
    color: "krem",
    unit: "pcs",
    stockQty: 25,
    minStock: 5,
    unitCost: 500,
    updatedAt: nowIso,
  },
]

export const MOCK_ORDERS: OrderDTO[] = [
  {
    id: "ord_pending_01",
    storeId: MOCK_STORE.id,
    orderCode: "ARP-20261221-01",
    source: "SIMULATOR",
    customerName: "Rani (Sintetis)",
    customerEmail: "rani.sintetis@example.com",
    customerContact: "@rani.demo",
    orderMode: "CUSTOM_BUDGET",
    rawChatText:
      "Kak mau custom budget 80k, pengen bunga biru sama kartu ucapan 'Selamat Sidang!', ambil besok jam 10 pagi ya. Sisanya terserah kakak.",
    wrappingColor: "biru",
    cardText: "Selamat Sidang!",
    pickupDatetime: "2026-12-22T10:00:00+07:00",
    serviceFee: 25000,
    overheadFee: 2500,
    totalPrice: 75000,
    estimatedHpp: 32400,
    estimatedProfit: 42600,
    paymentStatus: "UNPAID",
    status: "PENDING_APPROVAL",
    invoicePdfUrl: null,
    emailStatus: "PENDING",
    rejectionReason: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "ord_confirmed_01",
    storeId: MOCK_STORE.id,
    orderCode: "ARP-20261220-01",
    source: "PUBLIC_LINK",
    customerName: "Salsa (Sintetis)",
    customerEmail: "salsa.sintetis@example.com",
    customerContact: "@salsa.demo",
    orderMode: "PACKAGE",
    rawChatText: "Kak mau buket medium custom warna pink & lily tanpa kartu.",
    wrappingColor: "navy",
    cardText: null,
    pickupDatetime: "2026-12-21T14:00:00+07:00",
    serviceFee: 25000,
    overheadFee: 2500,
    totalPrice: 115000,
    estimatedHpp: 52000,
    estimatedProfit: 63000,
    paymentStatus: "PAID",
    status: "CONFIRMED",
    invoicePdfUrl: null,
    emailStatus: "FAILED",
    rejectionReason: null,
    createdAt: "2026-12-20T09:00:00.000Z",
    updatedAt: "2026-12-20T09:30:00.000Z",
  },
  ...MOCK_EXTRA_ORDERS,
]

export const MOCK_ORDER_ITEMS: OrderItemDTO[] = [
  {
    id: "oi_01",
    orderId: "ord_pending_01",
    catalogItemId: "cat_lily",
    customItemName: null,
    color: "biru",
    craftType: "PIPEWIRE",
    qtyPacks: 1,
    unitPrice: 11000,
    unitCostOverride: null,
    craftMinutesOverride: null,
    isNonCatalog: false,
  },
  {
    id: "oi_02",
    orderId: "ord_pending_01",
    catalogItemId: "cat_fmn",
    customItemName: null,
    color: "biru",
    craftType: "PIPEWIRE",
    qtyPacks: 1,
    unitPrice: 9000,
    unitCostOverride: null,
    craftMinutesOverride: null,
    isNonCatalog: false,
  },
  ...MOCK_EXTRA_ORDER_ITEMS,
]

export const MOCK_AGENT_RUNS: AgentRunDTO[] = [
  {
    id: "run_01",
    storeId: MOCK_STORE.id,
    orderId: "ord_pending_01",
    status: "PENDING_APPROVAL",
    intent: {
      orderMode: "CUSTOM_BUDGET",
      targetBudget: 80000,
      wrappingColor: "biru",
    },
    stepsLog: [
      {
        stage: "TRIAGE",
        model: "llama-3.1-8b-instant",
        output: { classification: "ORDER_REQUEST", confidence: 0.96 },
        durationMs: 210,
        status: "DONE",
      },
      {
        stage: "TOOL",
        toolName: "check_inventory_with_waste",
        output: { wrappingLembar: 2.5, remainingAfter: 1.0 },
        durationMs: 42,
        status: "WARNING",
      },
      {
        stage: "COMPOSER",
        model: "llama-3.1-8b-instant",
        output: { draftReady: true },
        durationMs: 320,
        status: "DONE",
      },
    ],
    proposedComposition: { wrappingLembar: 2.5, ribbonMeters: 1.2 },
    proposedReply:
      "Halo Kak Rani! Untuk budget Rp80.000 kami rekomendasikan Lily biru + Forget Me Not (4 tangkai) dengan wrapping biru & kartu ucapan gratis.",
    warnings: [
      {
        code: "LOW_STOCK_SCRAP_CHECK",
        severity: "MEDIUM",
        message:
          "Stok Kertas Wrapping Cellophane Biru tersisa 3,5 lembar (estimasi pakai 2,5 lembar + buffer 15%). Cek fisik kertas sebelum menyetujui.",
      },
    ],
    reviewedAt: null,
    createdAt: nowIso,
  },
  ...MOCK_AGENT_RUN_FIXTURES,
]

export const MOCK_SLOTS: ProductionSlotDTO[] = [
  {
    id: "slot_01",
    storeId: MOCK_STORE.id,
    slotDate: "2026-12-22",
    maxBouquets: 5,
    bookedBouquets: 2,
    maxCraftMinutes: 240,
    bookedMinutes: 95,
    notes: "Kelas pagi 08.00–10.00 WIB",
  },
]

export const MOCK_RESTOCK_DRAFTS: RestockDraftDTO[] = [
  ...MOCK_RESTOCK_FIXTURES,
]

export const MOCK_LEDGER_ENTRIES: LedgerEntryDTO[] = [
  {
    id: "led_01",
    storeId: MOCK_STORE.id,
    orderId: "ord_confirmed_01",
    restockDraftId: null,
    entryType: "REVENUE",
    amount: 115000,
    description: "Penjualan pesanan contoh ARP-20261220-01 (sintetis)",
    createdAt: "2026-12-20T09:30:00.000Z",
  },
  {
    id: "led_02",
    storeId: MOCK_STORE.id,
    orderId: "ord_confirmed_01",
    restockDraftId: null,
    entryType: "COGS_HPP",
    amount: 52000,
    description: "HPP bahan pesanan ARP-20261220-01 (sintetis)",
    createdAt: "2026-12-20T09:30:00.000Z",
  },
]
