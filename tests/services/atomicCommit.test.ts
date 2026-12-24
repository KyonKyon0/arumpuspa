import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, it } from "node:test"
import { createClient, type Client } from "@libsql/client"
import {
  CommitConflictError,
  commitOrderApproval,
} from "../../server/services/orderCommit"
import { commitRestockApproval } from "../../server/services/restockCommit"

async function createTestDb(): Promise<{ db: Client; cleanup: () => void }> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "arumpuspa-test-"))
  const dbPath = path.join(tmpDir, "test.db")
  const db = createClient({ url: `file:${dbPath}` })
  const ddl = fs.readFileSync(
    path.join(process.cwd(), "server", "db", "schema.sql"),
    "utf8"
  )
  await db.executeMultiple(ddl)

  await db.execute({
    sql: `INSERT INTO stores (id, slug, name) VALUES ('st_1', 'demo', 'Demo Studio')`,
    args: [],
  })
  await db.execute({
    sql: `INSERT INTO materials (id, store_id, name, category, color, unit, stock_qty, min_stock, unit_cost)
          VALUES ('mat_wrap', 'st_1', 'Cellophane', 'WRAPPING', 'Pink', 'lembar', 3.5, 2.0, 2500)`,
    args: [],
  })
  await db.execute({
    sql: `INSERT INTO catalog_items (id, store_id, name, item_type, craft_type, selling_price, stems_per_pack, craft_minutes, bom_recipe_json)
          VALUES ('cat_1', 'st_1', 'Paket Mini', 'PACKAGE', 'PIPEWIRE', 50000, 3, 30, '[{"material_id":"mat_wrap","qty_needed":2.5}]')`,
    args: [],
  })
  await db.execute({
    sql: `INSERT INTO production_slots (id, store_id, slot_date, max_bouquets, booked_bouquets, max_craft_minutes, booked_minutes)
          VALUES ('slot_1', 'st_1', '2026-12-26', 2, 0, 120, 0)`,
    args: [],
  })
  await db.execute({
    sql: `INSERT INTO orders (id, store_id, order_code, source, customer_name, order_mode, raw_chat_text, pickup_datetime, status)
          VALUES ('ord_1', 'st_1', 'ARP-TEST-01', 'SIMULATOR', 'Rani', 'PACKAGE', 'Pesan paket mini', '2026-12-26T10:00:00Z', 'PENDING_APPROVAL')`,
    args: [],
  })
  await db.execute({
    sql: `INSERT INTO order_items (id, order_id, catalog_item_id, qty_packs, unit_price, is_non_catalog)
          VALUES ('oi_1', 'ord_1', 'cat_1', 1, 50000, 0)`,
    args: [],
  })
  return {
    db,
    cleanup: () => {
      db.close()
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true })
      } catch {
        // Windows may briefly retain the SQLite handle after close().
      }
    },
  }
}

describe("atomicCommit services (BEGIN IMMEDIATE + Zero N+1)", () => {
  it("commits order approval atomically, deducts decimal stock, books slot, and flags low stock", async () => {
    const { db, cleanup } = await createTestDb()
    try {
      const res = await commitOrderApproval(
        {
          storeId: "st_1",
          orderId: "ord_1",
          input: {
            decision: "APPROVED",
            finalServiceFee: 25_000,
            finalTotalPrice: 75_000,
            finalReply: "Pesanan dikonfirmasi.",
            paymentStatus: "UNPAID",
          },
        },
        db
      )

      assert.equal(res.status, "CONFIRMED")
      assert.equal(res.totalPrice, 75_000)
      assert.equal(res.lowStockItems.length, 1)
      assert.equal(res.lowStockItems[0]?.remainingQty, 1)

      const mat = await db.execute("SELECT stock_qty FROM materials WHERE id = 'mat_wrap'")
      assert.equal(Number(mat.rows[0]?.stock_qty), 1)

      const slot = await db.execute(
        "SELECT booked_bouquets, booked_minutes FROM production_slots WHERE id = 'slot_1'"
      )
      assert.equal(Number(slot.rows[0]?.booked_bouquets), 1)
      assert.equal(Number(slot.rows[0]?.booked_minutes), 30)

      const ledger = await db.execute("SELECT entry_type, amount FROM ledger_entries ORDER BY entry_type")
      assert.equal(ledger.rows.length, 2)

      await assert.rejects(
        () =>
          commitOrderApproval(
            {
              storeId: "st_1",
              orderId: "ord_1",
              input: {
                decision: "APPROVED",
                finalServiceFee: 25_000,
                finalTotalPrice: 75_000,
                finalReply: "Dobel approve",
                paymentStatus: "UNPAID",
              },
            },
            db
          ),
        (err: unknown) => err instanceof CommitConflictError && err.code === "INVALID_STATUS"
      )
    } finally {
      cleanup()
    }
  })

  it("rolls back completely when stock is insufficient", async () => {
    const { db, cleanup } = await createTestDb()
    try {
      await db.execute("UPDATE materials SET stock_qty = 1.0 WHERE id = 'mat_wrap'")

      await assert.rejects(
        () =>
          commitOrderApproval(
            {
              storeId: "st_1",
              orderId: "ord_1",
              input: {
                decision: "APPROVED",
                finalServiceFee: 25_000,
                finalTotalPrice: 75_000,
                finalReply: "Harus gagal",
                paymentStatus: "UNPAID",
              },
            },
            db
          ),
        (err: unknown) => err instanceof CommitConflictError && err.code === "INSUFFICIENT_STOCK"
      )

      const order = await db.execute("SELECT status FROM orders WHERE id = 'ord_1'")
      assert.equal(String(order.rows[0]?.status), "PENDING_APPROVAL")
      const slot = await db.execute("SELECT booked_bouquets FROM production_slots WHERE id = 'slot_1'")
      assert.equal(Number(slot.rows[0]?.booked_bouquets), 0)
      const ledger = await db.execute("SELECT COUNT(*) AS cnt FROM ledger_entries")
      assert.equal(Number(ledger.rows[0]?.cnt), 0)
    } finally {
      cleanup()
    }
  })

  it("commits restock approval atomically and prevents double approval", async () => {
    const { db, cleanup } = await createTestDb()
    try {
      await db.execute({
        sql: `INSERT INTO restock_drafts (id, store_id, status, items_json, estimated_total_cost)
              VALUES ('rd_1', 'st_1', 'PENDING_APPROVAL', '[{"material_id":"mat_wrap","name":"Cellophane","unit":"lembar","qty_to_buy":5,"unit_cost":2500,"subtotal":12500}]', 12500)`,
        args: [],
      })

      const res = await commitRestockApproval(
        {
          storeId: "st_1",
          draftId: "rd_1",
          adjustedItems: [{ materialId: "mat_wrap", qtyToBuy: 6.5, unitCost: 2500 }],
        },
        db
      )
      assert.equal(res.status, "APPROVED")
      assert.equal(res.estimatedTotalCost, 16_250)

      const mat = await db.execute("SELECT stock_qty FROM materials WHERE id = 'mat_wrap'")
      assert.equal(Number(mat.rows[0]?.stock_qty), 10)

      await assert.rejects(
        () => commitRestockApproval({ storeId: "st_1", draftId: "rd_1" }, db),
        (err: unknown) => err instanceof CommitConflictError && err.code === "INVALID_STATUS"
      )
    } finally {
      cleanup()
    }
  })
})
