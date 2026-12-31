import { icon, type Icon } from "./icons.ts"
import type { Snapshot } from "./simulation.ts"

export const money = (v: number) =>
  (v / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })
export function safe(value: unknown) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}
export function title(value: string) {
  return safe(
    value
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replaceAll("_", " ")
      .replace(/^./, (c) => c.toUpperCase()),
  )
}
export function control(key: string, glyph: Icon, label: string, extra = "") {
  return `<button class="icon" data-do="${safe(key)}" title="${safe(label)}" aria-label="${safe(label)}" ${extra}>${icon(glyph)}</button>`
}
export function heading(s: Snapshot) {
  const w = s.lastWeather
  const weather = w.episode ? title(w.episode) : w.rain ? "Rain" : w.heat ? "Hot" : "Clear"
  return `<section class="heading"><h1>${safe(s.name)}</h1><span class="badge">Sandbox</span><div class="clock"><span class="weather">${icon(w.rain ? "CloudRain" : "Sun", 19)}${weather}</span><span>${icon("CalendarDays", 17)}Day ${String(s.calendar.day)} · ${String(s.calendar.quarter * 6).padStart(2, "0")}:00</span><code>Tick ${String(s.tick)}</code></div><button class="primary" data-do="actions">${icon("Plus")}New action</button></section>`
}

function chart(values: number[], id: string) {
  const min = Math.min(...values),
    range = Math.max(...values) - min
  const points = values
    .map(
      (v, i) =>
        `${String((100 * i) / Math.max(1, values.length - 1))},${String(range ? 32 - (28 * (v - min)) / range : 18)}`,
    )
    .join(" ")
  return `<svg class="spark" viewBox="0 0 100 38" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity="0.28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#${id})" points="0,38 ${points} 100,38"/><polyline points="${points}" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`
}
export function metrics(s: Snapshot) {
  const cards: [string, Icon, "cash" | "revenue" | "inventory" | "water", string][] = [
    ["Cash balance", "Wallet", "cash", "#b4ed81"],
    ["Sales revenue", "ChartNoAxesCombined", "revenue", "#60dbb3"],
    ["Inventory", "Package", "inventory", "#f1c375"],
    ["Water reserves", "Droplets", "water", "#75bfff"],
  ]
  return (
    '<div class="metrics box">' +
    cards
      .map(([label, glyph, key, color]) => {
        const values = s.history.slice(-32).map((h) => h[key])
        const current = values.at(-1) ?? 0
        return `<button data-do="metric:${key}" style="--tone:${color}"><span>${icon(glyph, 17)}${label}</span><strong>${key === "cash" || key === "revenue" ? money(current) : current.toLocaleString("en-US") + " <small>units</small>"}</strong>${chart(values, key)}</button>`
      })
      .join("") +
    "</div>"
  )
}

const geometry = [
  ["North Bench", 28, 35, "64,120 91,90 383,40 406,193 355,211 84,257 59,126"],
  ["Mill Flat", 66, 21, "388,40 694,-10 738,144 444,195 439,171 408,177"],
  ["South Bend", 31, 74, "86,263 360,218 362,236 410,228 434,363 161,414 108,414"],
  ["Highland Orchard", 68, 64, "415,208 736,151 690,281 655,332 442,364"],
] as const
function plotName(s: Snapshot, p: Snapshot["plots"][number], i: number) {
  return (
    (s.name === "Riverbend Valley" ? geometry[i]?.[0] : undefined) ??
    `${title(p.site)} · ${title(p.asset)} ${String(p.slot + 1)}`
  )
}
export function plotInfo(s: Snapshot, i: number) {
  const p = s.plots[i]
  if (!p) throw new Error("Unknown plot")
  const job = s.jobs.find(
    (j) => j.site === p.site && j.slot === p.slot && ["cereal", "pulse", "picking"].includes(j.recipe),
  )
  const name = plotName(s, p, i)
  const crop = p.orchard ? "Orchard" : job ? title(job.recipe) : "Fallow"
  const glyph: Icon = p.orchard ? "Trees" : job?.recipe === "pulse" ? "Leaf" : "Wheat"
  const status = job ? "Growing" : p.orchard?.biologicallyReady ? "Ready" : "Idle"
  return { p, job, name, crop, glyph, status }
}
export function fields(s: Snapshot) {
  return `<section class="box fields"><h2>${icon("Sprout", 20)}Field monitor <small>${String(s.plots.length)} plots</small></h2>${
    s.plots
      .map((_, i) => {
        const { name, glyph, crop, status } = plotInfo(s, i)
        return `<button class="row" data-do="plot:${String(i)}"><i class="${glyph}">${icon(glyph, 21)}</i><b>${name}<small>${crop}</small></b><span class="dot ${status}">${status}</span>${icon("ChevronRight", 16)}</button>`
      })
      .join("") || "<p>No plots in this world.</p>"
  }<button class="link" data-do="page:Operations">View operations ${icon("ArrowRight", 16)}</button></section>`
}

export function mapView(s: Snapshot, layers: boolean, expanded: boolean) {
  const plots = s.name === "Riverbend Valley" ? geometry.slice(0, s.plots.length) : []
  return `<section class="map ${expanded ? "expanded" : ""}"><div class="viewport"><div class="terrain ${layers ? "" : "hidden"}"><svg viewBox="0 0 820 410" preserveAspectRatio="none">${plots.map(([, , , path], i) => `<polygon data-do="plot:${String(i)}" points="${path}"/>`).join("")}</svg>${plots.map(([, x, y], i) => `<button class="pin" style="left:${String(x)}%;top:${String(y)}%" data-do="plot:${String(i)}"><em></em>${plotInfo(s, i).name}</button>`).join("")}</div></div>
<div class="maphead">${plots.length ? '<button class="switch" data-do="dimension">3D view</button>' : "<strong>Illustrative terrain</strong>"}${control("layers", "Layers", "Toggle plots", `aria-pressed="${String(layers)}"`)}${control("expand", expanded ? "Minimize" : "Maximize", "Toggle full map")}</div>
<div class="zoom">${control("in", "Plus", "Zoom in")}${control("out", "Minus", "Zoom out")}${control("center", "Crosshair", "Reset view")}</div><span class="compass">N<svg width="15" height="20" viewBox="0 0 16 20"><path fill="white" d="M8 0 16 20 8 15 0 20Z"/><path fill="#989d94" d="M8 0 16 20 8 15Z"/></svg></span></section>`
}
