import { sql } from "drizzle-orm"
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core"

export interface BomRecipeRow {
  material_id: string
  qty_needed: number
}

export interface RestockItemRow {
  material_id: string
  name: string
  unit: string
  qty_to_buy: number
  unit_cost: number
  subtotal: number
}

export interface AgentStepLogRow {
  stage: string
  model?: string
  tool_name?: string
  input?: unknown
  output?: unknown
  duration_ms: number
  status: string
}

export interface AgentWarningRow {
  code: string
  severity: string
  message: string
}

const nowIsoUtc = sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`

export const stores = sqliteTable("stores", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  isDemo: integer("is_demo").notNull().default(0),
  dailyCapacityDefault: integer("daily_capacity_default").notNull().default(5),
  dailyMinutesDefault: integer("daily_minutes_default").notNull().default(240),
  targetMarginPct: real("target_margin_pct").notNull().default(40.0),
  createdAt: text("created_at").notNull().default(nowIsoUtc),
})

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull().default("SELLER"),
    createdAt: text("created_at").notNull().default(nowIsoUtc),
  },
  (table) => [index("idx_users_store_id").on(table.storeId)]
)

export const materials = sqliteTable(
  "materials",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull(),
    color: text("color").notNull(),
    unit: text("unit").notNull(),
    stockQty: real("stock_qty").notNull().default(0),
    minStock: real("min_stock").notNull().default(0),
    unitCost: integer("unit_cost").notNull(),
    updatedAt: text("updated_at").notNull().default(nowIsoUtc),
  },
  (table) => [index("idx_materials_store_cat").on(table.storeId, table.category)]
)

export const catalogItems = sqliteTable(
  "catalog_items",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    itemType: text("item_type").notNull(),
    craftType: text("craft_type").notNull(),
    sellingPrice: integer("selling_price").notNull(),
    stemsPerPack: integer("stems_per_pack").notNull().default(1),
    craftMinutes: integer("craft_minutes").notNull().default(15),
    bomRecipeJson: text("bom_recipe_json", { mode: "json" })
      .$type<BomRecipeRow[]>()
      .notNull()
      .default(sql`'[]'`),
    imageUrl: text("image_url"),
    isActive: integer("is_active").notNull().default(1),
  },
  (table) => [index("idx_catalog_store_active").on(table.storeId, table.isActive)]
)

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderCode: text("order_code").notNull().unique(),
    source: text("source").notNull(),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email"),
    customerContact: text("customer_contact"),
    orderMode: text("order_mode").notNull(),
    rawChatText: text("raw_chat_text").notNull(),
    wrappingColor: text("wrapping_color"),
    cardText: text("card_text"),
    pickupDatetime: text("pickup_datetime").notNull(),
    serviceFee: integer("service_fee").notNull().default(25000),
    overheadFee: integer("overhead_fee").notNull().default(2500),
    totalPrice: integer("total_price").notNull().default(0),
    estimatedHpp: integer("estimated_hpp").notNull().default(0),
    estimatedProfit: integer("estimated_profit").notNull().default(0),
    paymentStatus: text("payment_status").notNull().default("UNPAID"),
    status: text("status").notNull().default("PENDING_APPROVAL"),
    invoicePdfUrl: text("invoice_pdf_url"),
    emailStatus: text("email_status").notNull().default("PENDING"),
    rejectionReason: text("rejection_reason"),
    createdAt: text("created_at").notNull().default(nowIsoUtc),
    updatedAt: text("updated_at").notNull().default(nowIsoUtc),
  },
  (table) => [
    index("idx_orders_store_status").on(table.storeId, table.status),
    index("idx_orders_store_created").on(table.storeId, table.createdAt),
  ]
)

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    catalogItemId: text("catalog_item_id").references(() => catalogItems.id, {
      onDelete: "set null",
    }),
    customItemName: text("custom_item_name"),
    color: text("color"),
    craftType: text("craft_type"),
    qtyPacks: integer("qty_packs").notNull().default(1),
    unitPrice: integer("unit_price").notNull().default(0),
    unitCostOverride: integer("unit_cost_override"),
    craftMinutesOverride: integer("craft_minutes_override"),
    isNonCatalog: integer("is_non_catalog").notNull().default(0),
  },
  (table) => [index("idx_order_items_order_id").on(table.orderId)]
)

export const productionSlots = sqliteTable(
  "production_slots",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    slotDate: text("slot_date").notNull(),
    maxBouquets: integer("max_bouquets").notNull().default(5),
    bookedBouquets: integer("booked_bouquets").notNull().default(0),
    maxCraftMinutes: integer("max_craft_minutes").notNull().default(240),
    bookedMinutes: integer("booked_minutes").notNull().default(0),
    notes: text("notes"),
  },
  (table) => [
    uniqueIndex("uq_production_slots_store_date").on(table.storeId, table.slotDate),
  ]
)

export const restockDrafts = sqliteTable(
  "restock_drafts",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    sourceOrderId: text("source_order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("PENDING_APPROVAL"),
    itemsJson: text("items_json", { mode: "json" })
      .$type<RestockItemRow[]>()
      .notNull()
      .default(sql`'[]'`),
    estimatedTotalCost: integer("estimated_total_cost").notNull().default(0),
    aiSummary: text("ai_summary"),
    reviewedAt: text("reviewed_at"),
    createdAt: text("created_at").notNull().default(nowIsoUtc),
  },
  (table) => [index("idx_restock_store_status").on(table.storeId, table.status)]
)

export const ledgerEntries = sqliteTable(
  "ledger_entries",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    restockDraftId: text("restock_draft_id").references(() => restockDrafts.id, {
      onDelete: "set null",
    }),
    entryType: text("entry_type").notNull(),
    amount: integer("amount").notNull(),
    description: text("description").notNull(),
    createdAt: text("created_at").notNull().default(nowIsoUtc),
  },
  (table) => [index("idx_ledger_store_created").on(table.storeId, table.createdAt)]
)

export const agentRuns = sqliteTable(
  "agent_runs",
  {
    id: text("id").primaryKey(),
    storeId: text("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    status: text("status").notNull(),
    intentJson: text("intent_json", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
    stepsLogJson: text("steps_log_json", { mode: "json" })
      .$type<AgentStepLogRow[]>()
      .notNull()
      .default(sql`'[]'`),
    proposedCompositionJson: text("proposed_composition_json", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
    proposedReply: text("proposed_reply"),
    warningsJson: text("warnings_json", { mode: "json" })
      .$type<AgentWarningRow[]>()
      .notNull()
      .default(sql`'[]'`),
    reviewedAt: text("reviewed_at"),
    createdAt: text("created_at").notNull().default(nowIsoUtc),
  },
  (table) => [index("idx_agent_runs_store_order").on(table.storeId, table.orderId)]
)
