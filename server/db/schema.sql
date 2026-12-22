-- =====================================================================
-- Arumpuspa — Database Schema for Turso (libSQL / SQLite)
-- Reference: 06-spec.md v1.1 (10 Core Tables, Multi-Store Isolated)
-- Notes:
--   - Money values stored as INTEGER (Rupiah, no decimals)
--   - Fractional stock quantities stored as REAL (rounded in backend domain)
--   - Booleans stored as INTEGER (0 = false, 1 = true)
--   - Timestamps stored as TEXT (ISO-8601 UTC)
--   - Structured JSON payloads stored as TEXT (validated by Zod / Drizzle json mode)
-- =====================================================================

PRAGMA foreign_keys = ON;

-- 1. Stores (B2B Multi-Tenant Root)
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  daily_capacity_default INTEGER NOT NULL DEFAULT 5,
  daily_minutes_default INTEGER NOT NULL DEFAULT 240,
  target_margin_pct REAL NOT NULL DEFAULT 40.0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 2. Users (Store Owners)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, -- bcryptjs / scrypt hash; NEVER expose in API responses
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'SELLER' CHECK (role IN ('SELLER', 'DEMO')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

-- 3. Materials (Raw Inventory with Decimal Units)
CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('WRAPPING', 'RIBBON', 'PIPEWIRE', 'YARN', 'ARTIFICIAL', 'ACCESSORY')),
  color TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('lembar', 'meter', 'batang', 'gram', 'pcs')),
  stock_qty REAL NOT NULL DEFAULT 0,
  min_stock REAL NOT NULL DEFAULT 0,
  unit_cost INTEGER NOT NULL CHECK (unit_cost >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

-- 4. Catalog Items (Packages, Centerpieces, Fillers)
CREATE TABLE IF NOT EXISTS catalog_items (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  name TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('PACKAGE', 'CENTERPIECE', 'FILLER')),
  craft_type TEXT NOT NULL CHECK (craft_type IN ('CROCHET', 'PIPEWIRE', 'ARTIFICIAL', 'MIXED')),
  selling_price INTEGER NOT NULL CHECK (selling_price >= 0),
  stems_per_pack INTEGER NOT NULL DEFAULT 1 CHECK (stems_per_pack >= 1),
  craft_minutes INTEGER NOT NULL DEFAULT 15 CHECK (craft_minutes >= 1),
  bom_recipe_json TEXT NOT NULL DEFAULT '[]', -- Array<{ material_id, qty_needed }>
  image_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

-- 5. Orders (Synthetic Customer Data in Demo)
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  order_code TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL CHECK (source IN ('PUBLIC_LINK', 'WEB_PASTE', 'SIMULATOR', 'WEBHOOK_N8N')),
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_contact TEXT,
  order_mode TEXT NOT NULL CHECK (order_mode IN ('PACKAGE', 'CUSTOM_ITEM', 'CUSTOM_BUDGET')),
  raw_chat_text TEXT NOT NULL,
  wrapping_color TEXT,
  card_text TEXT,
  pickup_datetime TEXT NOT NULL,
  service_fee INTEGER NOT NULL DEFAULT 25000 CHECK (service_fee >= 0),
  overhead_fee INTEGER NOT NULL DEFAULT 2500 CHECK (overhead_fee >= 0),
  total_price INTEGER NOT NULL DEFAULT 0 CHECK (total_price >= 0),
  estimated_hpp INTEGER NOT NULL DEFAULT 0 CHECK (estimated_hpp >= 0),
  estimated_profit INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'DP', 'PAID')),
  status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    status IN ('ANALYZING', 'PENDING_APPROVAL', 'CONFIRMED', 'IN_PRODUCTION', 'COMPLETED', 'REJECTED')
  ),
  invoice_pdf_url TEXT,
  email_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (
    email_status IN ('PENDING', 'SENT', 'FAILED', 'SKIPPED_NO_EMAIL')
  ),
  rejection_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

-- 6. Order Items (Supports Non-Catalog Lock)
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  catalog_item_id TEXT,
  custom_item_name TEXT,
  color TEXT,
  craft_type TEXT,
  qty_packs INTEGER NOT NULL DEFAULT 1 CHECK (qty_packs >= 1),
  unit_price INTEGER NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  unit_cost_override INTEGER,
  craft_minutes_override INTEGER,
  is_non_catalog INTEGER NOT NULL DEFAULT 0 CHECK (is_non_catalog IN (0, 1)),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (catalog_item_id) REFERENCES catalog_items(id) ON DELETE SET NULL
);

-- 7. Production Slots (Daily Capacity Tracking)
CREATE TABLE IF NOT EXISTS production_slots (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  slot_date TEXT NOT NULL, -- YYYY-MM-DD
  max_bouquets INTEGER NOT NULL DEFAULT 5 CHECK (max_bouquets >= 0),
  booked_bouquets INTEGER NOT NULL DEFAULT 0 CHECK (booked_bouquets >= 0),
  max_craft_minutes INTEGER NOT NULL DEFAULT 240 CHECK (max_craft_minutes >= 0),
  booked_minutes INTEGER NOT NULL DEFAULT 0 CHECK (booked_minutes >= 0),
  notes TEXT,
  UNIQUE (store_id, slot_date),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

-- 8. Restock Drafts (Proactive HITL Gate #2)
CREATE TABLE IF NOT EXISTS restock_drafts (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  source_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    status IN ('PENDING_APPROVAL', 'APPROVED', 'REJECTED')
  ),
  items_json TEXT NOT NULL DEFAULT '[]', -- Array<{ material_id, name, unit, qty_to_buy, unit_cost, subtotal }>
  estimated_total_cost INTEGER NOT NULL DEFAULT 0 CHECK (estimated_total_cost >= 0),
  ai_summary TEXT,
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY (source_order_id) REFERENCES orders(id) ON DELETE SET NULL
);

-- 9. Ledger Entries (Automated Bookkeeping)
CREATE TABLE IF NOT EXISTS ledger_entries (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  order_id TEXT,
  restock_draft_id TEXT,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('REVENUE', 'COGS_HPP', 'RESTOCK_EXPENSE', 'OVERHEAD')),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
  FOREIGN KEY (restock_draft_id) REFERENCES restock_drafts(id) ON DELETE SET NULL
);

-- 10. Agent Runs (Multi-Model Reasoning Traceability Log)
CREATE TABLE IF NOT EXISTS agent_runs (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  order_id TEXT,
  status TEXT NOT NULL CHECK (
    status IN ('ANALYZING', 'FAQ_CLOSED', 'PENDING_APPROVAL', 'APPROVED', 'EDITED_APPROVED', 'REJECTED', 'FAILED')
  ),
  intent_json TEXT NOT NULL DEFAULT '{}',
  steps_log_json TEXT NOT NULL DEFAULT '[]', -- Array<{ stage, model, tool_name?, input, output, duration_ms, status }>
  proposed_composition_json TEXT NOT NULL DEFAULT '{}',
  proposed_reply TEXT,
  warnings_json TEXT NOT NULL DEFAULT '[]', -- Array<{ code, severity, message }>
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

-- Performance & Multi-Tenant Indexes
CREATE INDEX IF NOT EXISTS idx_users_store_id ON users(store_id);
CREATE INDEX IF NOT EXISTS idx_materials_store_cat ON materials(store_id, category);
CREATE INDEX IF NOT EXISTS idx_catalog_store_active ON catalog_items(store_id, is_active);
CREATE INDEX IF NOT EXISTS idx_orders_store_status ON orders(store_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_restock_store_status ON restock_drafts(store_id, status);
CREATE INDEX IF NOT EXISTS idx_ledger_store_created ON ledger_entries(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_store_order ON agent_runs(store_id, order_id);
