import { money, plotInfo, safe, title } from "./dashboard.ts"
import { icon, type Icon } from "./icons.ts"
import type { Snapshot } from "./simulation.ts"

type Entry = Snapshot["log"][number]
type Field = Snapshot["plots"][number]
type Job = Snapshot["jobs"][number]
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
const quantity = (n: unknown) => (typeof n === "number" ? number.format(n) : "—")
const label = (s: unknown) => (typeof s === "string" ? title(s) : "—")
const fee = (v: unknown) => (typeof v === "number" ? money(v) : "—")
const units = (v: unknown) => quantity(v) + (v === 1 ? " unit" : " units")

// Keep the measurement time alongside each reading. The live soil state is private.
function heading(glyph: Icon, name: string, note = "") {
  return `<h3>${icon(glyph, 16)}${name}<small>${note}</small></h3>`
}

function stats(...pairs: [string, string][]) {
  return `<dl>${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`
}

function orchard(tree: Field["orchard"]) {
  if (!tree) return ""
  return (
    heading("Trees", "Orchard", tree.biologicallyReady ? "Ready to pick" : "Not ready") +
    stats(
      ["Tree age", quantity(tree.ageTicks) + " ticks"],
      ["Recovery left", quantity(tree.recoveryTicks) + " ticks"],
    )
  )
}

function jobRecord(job: Job | undefined) {
  if (!job) return heading("Clock3", "Production", "No active job")
  return (
    heading("Clock3", "Job #" + safe(job.id), "Due at tick " + safe(job.due)) +
    stats(
      ["Process", title(job.recipe)],
      [
        "Probe moisture",
        job.reading ? units(job.reading.moisture) + " · Tick " + safe(job.reading.tick) : "No reading",
      ],
    )
  )
}

function soil(sample: Field["sample"]) {
  if (!sample) return heading("Droplets", "Soil", "No sample recorded")
  return (
    heading("Droplets", "Soil sample", "Tick " + safe(sample.tick)) +
    stats(
      ["Mineral nitrogen", quantity(sample.mineralNGrams) + " g"],
      ["Moisture", units(sample.moisture)],
    )
  )
}

function harvests(p: Field) {
  const count = quantity(p.harvests) + " total"
  const records = p.history
    .slice()
    .reverse()
    .map(
      (h) =>
        `<li><time>Tick ${safe(h.tick)}</time><b>${title(h.crop)}</b><span>${units(h.quantity)}</span></li>`,
    )
    .join("")
  return heading("History", "Recent harvests", count) + (records ? `<ol>${records}</ol>` : "")
}

const summaries: ReadonlyMap<string, (e: Entry) => [string, string]> = new Map([
  [
    "materialInput",
    (e) => [
      `${label(e["recipe"])} started`,
      `${quantity(e["inputGrams"])} g input · Due at tick ${safe(e["due"])}`,
    ],
  ],
  [
    "conversion",
    (e) => [
      `${label(e["good"])} conversion`,
      `${quantity(e["outputGrams"])} g output · ${quantity(e["residueGrams"])} g residue`,
    ],
  ],
  [
    "output",
    (e) => [
      `${label(e["good"])} harvested · ${units(e["quantity"])}`,
      `Water used ${quantity(e["waterUsed"])} of ${units(e["demand"])} demanded`,
    ],
  ],
  ["pump", (e) => ["Irrigation withdrawal", `${units(e["withdrawn"])} · ${fee(e["fee"])}`]],
  ["allocation", (e) => ["Water allocated", units(e["quantity"] ?? e["withdrawn"])]],
  ["measurement", (e) => ["Moisture probe", `${units(e["moisture"])} · ${fee(e["fee"])}`]],
  [
    "soilSample",
    (e) => [
      "Soil sampled",
      `${quantity(e["mineralNGrams"])} g N · ${units(e["moisture"])} moisture · ${fee(e["cents"])}`,
    ],
  ],
  [
    "fertilizer",
    (e) => [
      "Fertilizer applied",
      quantity(e["grams"]) +
        " g N · " +
        (e["source"] === "inventory" ? units(e["units"]) + " from stock" : fee(e["cents"])),
    ],
  ],
])

function journal(receipts: readonly Entry[]) {
  const seen = new Map<string, number>()
  const entries = receipts
    .slice(-100)
    .reverse()
    .map((e) => {
      const [name, note] = summaries.get(e.kind)?.(e) ?? [title(e.kind), "View raw receipt"]
      const id = [e.tick, e.kind, e["job"], e["index"]].join("-")
      const instance = seen.get(id) ?? 0
      seen.set(id, instance + 1)
      return `<details data-receipt="${safe(id)}-${String(instance)}">
      <summary><time>Tick ${safe(e.tick)}</time><span><b>${name}</b><small>${note}</small></span>${icon("ChevronRight", 15)}</summary>
      <pre>${safe(JSON.stringify(e, null, 2))}</pre>
    </details>`
    })
    .join("")
  return (
    heading("ReceiptText", "Last 100 receipts", quantity(Math.min(receipts.length, 100)) + " shown") +
    (entries || "<p>No receipts recorded for this plot.</p>")
  )
}

export function fieldStats(s: Snapshot, i: number) {
  const { p, job, glyph, crop, status } = plotInfo(s, i)
  return `<div class="field-summary">${icon(glyph, 24)}<div><strong>${crop} · ${status}</strong><small>${title(p.site)} · ${title(p.asset)} slot ${safe(p.slot)}</small></div><time>Tick ${safe(s.tick)}</time></div>
  ${jobRecord(job)}${orchard(p.orchard)}${soil(p.sample)}${harvests(p)}`
}

export function fieldRecord(
  s: Snapshot,
  i: number,
  receipts: readonly Entry[],
  canFocus: boolean,
): string {
  return `<div class="field-record">
  <div class="field-stats">${fieldStats(s, i)}</div>
  ${canFocus ? `<button data-do="field:${safe(i)}">View in 3D ${icon("Crosshair", 16)}</button>` : ""}
  ${journal(receipts)}
  </div>`
}
