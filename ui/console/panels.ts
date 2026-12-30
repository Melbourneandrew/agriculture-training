import { money, safe, title } from "./dashboard.ts"
import { icon, type Icon } from "./icons.ts"
import type { Snapshot } from "./simulation.ts"

type Entry = Snapshot["log"][number]

function table(glyph: Icon, label: string, headers: string[], rows: string[][]) {
  const head = headers.map((h) => `<th scope="col">${h}</th>`).join("")
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")
  return `<section class="box"><h2>${icon(glyph, 20)}${label}<small>${safe(rows.length)}</small></h2>${body ? `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : "<p>No current entries.</p>"}</section>`
}

export function operations(s: Snapshot) {
  const jobs = s.jobs.map((j) => [title(j.recipe), title(j.site), `Tick ${safe(j.due)}`])
  const trucks = s.trucks.map((t) => [
    `#${safe(t.id)}`,
    t.trip
      ? `${title(t.trip.from)} → ${title(t.trip.to)} · Tick ${safe(t.trip.due)}`
      : title(t.site ?? "Idle"),
    `${safe(t.fuelLitres)} / ${safe(t.tankLitres)} L`,
    `${safe(t.conditionBps / 100)}%`,
  ])
  const lots = Object.entries(s.firm.depots).flatMap(([site, d]) =>
    d.stock.map((l) => [
      title(site),
      title(l.good),
      String(l.quantity),
      String(l.remaining),
      d.cooling ? "On" : "Off",
    ]),
  )
  const cargo = s.cargo.flatMap((c) =>
    c.cargo.map((l) => [title(l.good), String(l.quantity), title(c.to), `Tick ${safe(c.due)}`]),
  )
  return `<div class="stack"><div class="grid">${table("Sprout", "Production", ["Process", "Site", "Due"], jobs)}${table("Tractor", "Fleet", ["Truck", "Location", "Fuel", "Condition"], trucks)}</div>${table("Truck", "In transit", ["Product", "Units", "Destination", "Due"], cargo)}${table("Warehouse", "Storage", ["Site", "Product", "Units", "Life remaining", "Cooling"], lots)}</div>`
}

export function markets(s: Snapshot) {
  const quotes = s.bidsAndAsks.map((q, i) => [
    title(q.good),
    title(q.site),
    money(q.bid),
    String(q.buys),
    money(q.ask),
    String(q.sells),
    `<button class="link" data-do="trade:${safe(i)}" aria-label="Trade ${title(q.good)} at ${title(q.site)}">Trade ${icon("ArrowUpRight", 15)}</button>`,
  ])
  return `<div class="stack">${table("Store", "Spot market", ["Product", "Site", "Bid", "Bid units", "Ask", "Ask units", ""], quotes)}${table(
    "ChartLine",
    "Reference prices",
    ["Product", "Price per unit"],
    s.indices.map((q) => [title(q.good), money(q.cents)]),
  )}</div>`
}

type Description = [Icon, string, string]
function caption(value: unknown) {
  return typeof value === "string" ? title(value) : ""
}
function describe(e: Entry): Description {
  const place = caption(e["site"] ?? e["place"])
  const good = caption(e["good"])
  switch (e.kind) {
    case "weather":
      return [
        e["heat"] ? "Thermometer" : "CloudSun",
        caption(e["episode"] ?? "Weather"),
        e["heat"] ? "High heat · Regional" : `Rain · ${safe(e["rain"])} units`,
      ]
    case "fill":
      return [
        "ShoppingCart",
        `${good} ${e["side"] === "sell" ? "sold" : "purchased"}`,
        `${safe(e["units"])} units · ${place}`,
      ]
    case "settlement":
      return ["CircleDollarSign", "Payment settled", money(Number(e["cents"]))]
    default:
      return operationsEntry(e, good, place)
  }
}
function operationsEntry(e: Entry, good: string, place: string): Description {
  switch (e.kind) {
    case "departure":
      return ["Truck", "Truck dispatched", `${title(String(e["from"]))} → ${title(String(e["to"]))}`]
    case "output":
      return ["Package", `${good} produced`, `${safe(e["quantity"])} units · ${place}`]
    case "spoilage":
      return ["Warehouse", `${good} spoiled`, `${safe(e["quantity"])} units · ${place}`]
    case "drive":
      return ["Truck", `Truck #${safe(e["truck"])}`, `${safe(e["km"])} km · ${safe(e["litres"])} L`]
    case "materialInput":
      return ["Factory", `${title(String(e["recipe"]))} started`, place]
    default:
      return [
        "ReceiptText",
        title(e.kind),
        [good, place].filter(Boolean).join(" · ") ||
          (e.seat === null ? "Public event" : "Company event"),
      ]
  }
}

const highlights = new Set([
  "fill",
  "settlement",
  "departure",
  "output",
  "materialInput",
  "spoilage",
  "waterCut",
  "rejected",
])
function recent(log: Entry[], indices: number[]) {
  const episode = indices.find((i) => log[i]?.["episode"])
  const selected = new Set<number>()
  if (episode !== undefined) selected.add(episode)
  for (const i of indices) {
    if (selected.size === 5) break
    if (highlights.has(log[i]?.kind ?? "")) selected.add(i)
  }
  for (const i of indices) {
    if (selected.size === 5) break
    selected.add(i)
  }
  return indices.filter((i) => selected.has(i))
}

export function activity(s: Snapshot, full: boolean) {
  const indices = Array.from(s.log.keys()).reverse()
  const rows = (full ? indices : recent(s.log, indices))
    .map((i) => {
      const e = s.log[i]
      if (!e) return ""
      const [glyph, label, subtitle] = describe(e)
      return `<button class="row" data-do="event:${safe(i)}"><i class="${glyph}">${icon(glyph, 20)}</i><b>${label}<small>${subtitle}</small></b><span>Tick ${safe(e.tick)}</span>${icon("ChevronRight", 16)}</button>`
    })
    .join("")
  const link = full
    ? ""
    : `<button class="link" data-do="page:Journal">View journal ${icon("ArrowRight", 16)}</button>`
  return `<section class="box"><h2>${icon(full ? "BookOpen" : "Activity", 20)}${full ? "Journal" : "Recent activity"}<small>${full ? `${safe(indices.length)} events` : ""}</small></h2>${rows || "<p>No events recorded yet.</p>"}${link}</section>`
}

export function eventDetail(s: Snapshot, index: number) {
  const e = s.log[index]
  if (!e) return "<p>This event has left the journal.</p>"
  const [, label, subtitle] = describe(e)
  return `<h3>${label} · Tick ${safe(e.tick)}</h3><p>${subtitle}</p><pre>${safe(JSON.stringify(e, null, 2))}</pre><p>Resuming overwrites this tick and all later actions. Export your log first to keep a copy.</p><button class="primary" data-do="rewind:${safe(e.tick)}">${icon("RotateCcw")}Resume before tick ${safe(e.tick)}</button>`
}
