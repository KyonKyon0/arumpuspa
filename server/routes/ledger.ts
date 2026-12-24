import { and, asc, desc, eq, gte, lte } from "drizzle-orm"
import { Hono } from "hono"
import type { LedgerEntryType } from "../../shared/schemas"
import { getDb } from "../db/client"
import { ledgerEntries, productionSlots } from "../db/schema"
import { getSession, requireSellerAuth } from "../middleware/auth"

export const ledgerRouter = new Hono()

ledgerRouter.use("*", requireSellerAuth)

ledgerRouter.get("/summary", async (c) => {
  const session = getSession(c)
  const from = c.req.query("from")
  const to = c.req.query("to")
  const db = getDb()

  const conditions = [eq(ledgerEntries.storeId, session.storeId)]
  if (from) conditions.push(gte(ledgerEntries.createdAt, from))
  if (to) conditions.push(lte(ledgerEntries.createdAt, to))

  const [entryRows, slotRows] = await Promise.all([
    db
      .select()
      .from(ledgerEntries)
      .where(and(...conditions))
      .orderBy(desc(ledgerEntries.createdAt))
      .limit(200),
    db
      .select()
      .from(productionSlots)
      .where(eq(productionSlots.storeId, session.storeId))
      .orderBy(asc(productionSlots.slotDate))
      .limit(30),
  ])

  let revenue = 0
  let cogsHpp = 0
  let restockExpense = 0

  const entries = entryRows.map((row) => {
    if (row.entryType === "REVENUE") revenue += row.amount
    else if (row.entryType === "COGS_HPP") cogsHpp += row.amount
    else if (row.entryType === "RESTOCK_EXPENSE") restockExpense += row.amount

    return {
      id: row.id,
      storeId: row.storeId,
      orderId: row.orderId,
      restockDraftId: row.restockDraftId,
      entryType: row.entryType as LedgerEntryType,
      amount: row.amount,
      description: row.description,
      createdAt: row.createdAt,
    }
  })

  return c.json({
    revenue,
    cogsHpp,
    restockExpense,
    netProfit: revenue - cogsHpp - restockExpense,
    entries,
    slots: slotRows,
  })
})
