import type { SimulatorPreset } from "../../components/agent/types"
import type { AgentRunDTO } from "../types"

export const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: "preset_budget_80k",
    title: "Custom Budget 80k",
    subtitle: "3 bunga biru, kartu ucapan, ambil besok — cek wrapping 2,5 lembar",
    tag: "CUSTOM BUDGET",
    tone: "safe",
    customerName: "Nadia (Sintetis)",
    customerEmail: "nadia.sintetis@example.com",
    customerContact: "@nadia.demo",
    pickupOffsetDays: 1,
    pickupTime: "10:00",
    rawMessage:
      "Kak mau custom budget 80k, pengen tema biru dengan kartu ucapan 'Selamat Wisuda!', ambil besok jam 10 pagi ya. Sisanya terserah kakak.",
    source: "SIMULATOR",
  },
  {
    id: "preset_crochet_50k",
    title: "Paket 50k Full Crochet",
    subtitle: "Margin tipis di bawah target 40% — agen beri peringatan kompromi",
    tag: "MARGIN TIPIS",
    tone: "warn",
    customerName: "Dina (Sintetis)",
    customerEmail: "dina.sintetis@example.com",
    customerContact: "@dina.demo",
    pickupOffsetDays: 1,
    pickupTime: "15:00",
    rawMessage:
      "Kak mau paket 50k tapi isinya full crochet mawar semua ya, warna pink pastel, tanpa kartu ucapan. Ambil besok sore.",
    source: "SIMULATOR",
  },
  {
    id: "preset_non_catalog",
    title: "Request Bunga Non-Katalog",
    subtitle: "Minta bunga Anggrek Ungu di luar katalog — tombol Approve terkunci",
    tag: "NON-KATALOG",
    tone: "danger",
    customerName: "Bima (Sintetis)",
    customerEmail: "bima.sintetis@example.com",
    customerContact: "@bima.demo",
    pickupOffsetDays: 2,
    pickupTime: "13:00",
    rawMessage:
      "Halo kak, bisa request buket medium isi 1 Anggrek Ungu kawat bulu (custom di luar katalog) + 1 Forget Me Not biru, wrapping sage, kartu 'Semangat Sidang!'.",
    source: "SIMULATOR",
  },
]

const nowIso = "2026-12-23T09:15:00.000Z"

/**
 * Extended synthetic agent runs covering all log states (DONE, WARNING, LOCKED, FAILED, FAQ_CLOSED)
 * for local UI testing without requiring live Groq calls.
 */
export const MOCK_AGENT_RUN_FIXTURES: AgentRunDTO[] = [
  {
    id: "run_02_margin",
    storeId: "store_demo_01",
    orderId: "ord_pending_02_margin",
    status: "PENDING_APPROVAL",
    intent: {
      orderMode: "PACKAGE",
      targetBudget: 50000,
      craftPreference: "CROCHET",
    },
    stepsLog: [
      {
        stage: "TRIAGE",
        model: "llama-3.1-8b-instant",
        output: { classification: "ORDER_REQUEST", confidence: 0.94 },
        durationMs: 185,
        status: "DONE",
      },
      {
        stage: "ORCHESTRATOR",
        model: "llama-3.3-70b-versatile",
        output: { plan: ["check_catalog_and_rules", "check_inventory_with_waste"] },
        durationMs: 640,
        status: "DONE",
      },
      {
        stage: "TOOL",
        toolName: "check_catalog_and_rules",
        input: { orderMode: "PACKAGE", price: 50000, fullCrochet: true },
        output: { hpp: 36500, marginPct: 27, targetMarginPct: 40 },
        durationMs: 38,
        status: "WARNING",
      },
      {
        stage: "TOOL",
        toolName: "check_craft_time_and_slots",
        input: { date: "2026-12-24", craftMinutes: 65 },
        output: { bookedMinutes: 95, maxCraftMinutes: 240, fits: true },
        durationMs: 29,
        status: "DONE",
      },
      {
        stage: "COMPOSER",
        model: "llama-3.1-8b-instant",
        output: { draftReady: true },
        durationMs: 290,
        status: "DONE",
      },
    ],
    proposedComposition: {
      wrappingLembar: 1.5,
      ribbonMeters: 0.8,
      craftMinutes: 65,
      marginPct: 27,
    },
    proposedReply:
      "Halo Kak Dina! Untuk paket Rp50.000 dengan seluruh bunga crochet, biaya bahannya cukup tinggi. Kami sarankan kombinasi 1 Mawar Crochet + 1 Filler Kawat Bulu agar tetap cantik di Rp50.000, atau upgrade paket ke Rp65.000 untuk full crochet ya Kak.",
    warnings: [
      {
        code: "LOW_MARGIN_PACKAGE",
        severity: "HIGH",
        message:
          "Margin paket full crochet hanya 27% (di bawah target toko 40%). Pertimbangkan kompromi filler atau naikkan harga menjadi Rp65.000.",
      },
    ],
    reviewedAt: null,
    createdAt: nowIso,
  },
  {
    id: "run_03_locked",
    storeId: "store_demo_01",
    orderId: "ord_pending_03_locked",
    status: "PENDING_APPROVAL",
    intent: {
      orderMode: "CUSTOM_ITEM",
      wrappingColor: "sage",
      nonCatalogDetected: true,
    },
    stepsLog: [
      {
        stage: "TRIAGE",
        model: "llama-3.1-8b-instant",
        output: { classification: "ORDER_REQUEST", confidence: 0.98 },
        durationMs: 195,
        status: "DONE",
      },
      {
        stage: "TOOL",
        toolName: "compose_or_validate_bouquet",
        input: { items: ["Anggrek Ungu (non-katalog)", "Forget Me Not"] },
        output: { minTwoItemsOk: true, bundleApplied: "4 stems/pack", isNonCatalog: true },
        durationMs: 44,
        status: "LOCKED",
      },
      {
        stage: "TOOL",
        toolName: "check_inventory_with_waste",
        input: { wrappingColor: "sage", size: "MEDIUM" },
        output: { wrappingLembar: 2.5, remainingAfter: 9.5 },
        durationMs: 31,
        status: "DONE",
      },
      {
        stage: "COMPOSER",
        model: "llama-3.1-8b-instant",
        output: { draftReady: true },
        durationMs: 265,
        status: "DONE",
      },
    ],
    proposedComposition: {
      wrappingLembar: 2.5,
      ribbonMeters: 1.2,
      craftMinutes: 15,
      nonCatalogCount: 1,
    },
    proposedReply:
      "Halo Kak Bima! Untuk permintaan khusus Anggrek Ungu + Forget Me Not (4 tangkai/pack) wrapping sage, kami cek dulu estimasi harga dan waktu pengerjaannya ya. Segera kami kabari!",
    warnings: [
      {
        code: "NON_CATALOG_LOCK",
        severity: "CRITICAL",
        message:
          "Item 'Anggrek Ungu (kawat bulu)' belum ada di katalog. Tombol Approve dikunci sampai harga jual, modal, dan menit pembuatan diisi.",
      },
    ],
    reviewedAt: null,
    createdAt: nowIso,
  },
  {
    id: "run_04_faq",
    storeId: "store_demo_01",
    orderId: null,
    status: "FAQ_CLOSED",
    intent: {
      topic: "STORE_HOURS_LOCATION",
      confidence: 0.97,
    },
    stepsLog: [
      {
        stage: "TRIAGE",
        model: "llama-3.1-8b-instant",
        output: { classification: "FAQ_GREETING", confidence: 0.97 },
        durationMs: 140,
        status: "DONE",
      },
      {
        stage: "COMPOSER",
        model: "llama-3.1-8b-instant",
        output: { replyOnly: true, orderCreated: false },
        durationMs: 210,
        status: "DONE",
      },
    ],
    proposedComposition: {},
    proposedReply:
      "Halo! Arumpuspa buka setiap hari pukul 08.00–20.00 WIB untuk pengambilan pesanan. Kamu bisa langsung pilih paket atau rakit custom bouquet lewat tautan di bio kami ya.",
    warnings: [],
    reviewedAt: nowIso,
    createdAt: nowIso,
  },
]
