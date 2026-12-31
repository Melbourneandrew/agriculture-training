import { locations, valleyMap } from "./vector-map.ts"
import { overlay } from "./scene/director.ts"
import { icon, type Icon } from "./icons.ts"
import { plotJob, type Snapshot } from "./simulation.ts"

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
  return `<section class="heading"><h1>${safe(s.name)}</h1><span class="badge">Observer</span><div class="clock"><span class="weather">${icon(w.rain ? "CloudRain" : "Sun", 19)}${weather}</span><span>${icon("CalendarDays", 17)}Day ${String(s.calendar.day)} · ${String(s.calendar.quarter * 6).padStart(2, "0")}:00</span><code>Tick ${String(s.tick)}</code></div></section>`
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

const names = ["North Bench", "Mill Flat", "South Bend", "Highland Orchard"]
function plotName(s: Snapshot, p: Snapshot["plots"][number], i: number) {
  return (
    (s.name === "Riverbend Valley" ? names[i] : undefined) ??
    `${title(p.site)} · ${title(p.asset)} ${String(p.slot + 1)}`
  )
}
export function plotInfo(s: Snapshot, i: number) {
  const p = s.plots[i]
  if (!p) throw new Error("Unknown plot")
  const job = plotJob(s, p)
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

function surface(plot: ReturnType<typeof plotInfo>) {
  if (plot.p.orchard) return "orchard"
  if (!plot.job) return "fallow"
  return plot.job.recipe === "pulse" ? "pulse" : "cereal"
}
function pin(plot: ReturnType<typeof plotInfo>, i: number) {
  const point = locations[i]
  if (!point) return ""
  return `<button class="pin ${surface(plot)}" style="left:${String(point[0] / 10)}%;top:${String(point[1] / 6.4)}%" data-do="plot:${String(i)}">${icon(plot.glyph, 18)}<span>${plot.name}<small>${plot.crop} · ${plot.status}</small></span></button>`
}

export function mapView(s: Snapshot, expanded: boolean) {
  const plots = s.name === "Riverbend Valley" ? s.plots.slice(0, 4).map((_, i) => plotInfo(s, i)) : []
  return `<section class="map vector ${expanded ? "expanded" : ""}"><div class="viewport"><div class="terrain"><div class="atlas">${valleyMap(s, plots.map(surface))}${plots.map(pin).join("")}</div></div></div>
 ${expanded ? overlay(s.tick) : ""}
 <div class="maphead">${plots.length ? '<button class="switch" data-do="dimension">' + icon("Package", 16) + "3D view</button>" : "<strong>Illustrative terrain</strong>"}${expanded ? "" : control("expand", "Maximize", "Toggle full map")}</div>
 <div class="zoom">${control("in", "Plus", "Zoom in")}${control("out", "Minus", "Zoom out")}${control("center", "Crosshair", "Reset view")}</div>
 <span class="compass">N<svg width="15" height="20" viewBox="0 0 16 20"><path fill="white" d="M8 0 16 20 8 15 0 20Z"/><path fill="#989d94" d="M8 0 16 20 8 15Z"/></svg></span></section>`
}
