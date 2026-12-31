import { cerealRetention, bloomExposure, cropExposure, fieldRetention } from "./plot-hazards.ts"
import { draw } from "../core/kernel.ts"
import { recipe, type Action } from "./catalog.ts"
import { harvestOrchard, orchardFactor, progressOrchard } from "./orchard.ts"
import {
  leach,
  cropName,
  mineralize,
  nutrition,
  returnResidue,
  soilRules,
  zeroFlows,
} from "./nutrients.ts"
import { soilMoisture } from "./hydrology.ts"
import { at, quantity, remove, payment, type World, type Job, type Firm } from "./world.ts"
import { plotAt, plotFor, type Plot } from "./plot-state.ts"
type PlotAction = Extract<Action, { type: "sample_soil" | "fertilize" }>
function apply(w: World, f: Firm, a: Extract<PlotAction, { type: "fertilize" }>, p: Plot) {
  const { site, asset, slot, grams } = a
  const source = w.initial.setup.fertilizerSource ?? "direct"
  const cents = source === "inventory" ? 0 : grams * soilRules.fertilizerCentsPerGram
  if (f.cash < cents) return "working capital"
  const units = source === "inventory" ? grams / 100 : 0
  if (units) {
    const d = at(f, site)
    if (!Number.isInteger(units)) return "apply whole 100 g N units"
    if (quantity(d, "fertilizer") < units) return "missing fertilizer"
    remove(d, "fertilizer", units)
  }
  payment(w, f, cents)
  p.soil.mineralNGrams += grams
  p.soil.flow.purchased += grams
  w.events.push({ seat: f.seat, site, asset, slot, kind: "fertilizer", source, grams, units, cents })
  return undefined
}
export function manage(w: World, f: Firm, a: PlotAction): string | undefined {
  const { site, asset, slot } = a
  const p = plotAt(w, f.seat, site, asset, slot)
  if (!p) return "unknown plot"
  if (a.type === "fertilize") return apply(w, f, a, p)
  const cents = soilRules.sampleCents
  if (f.cash < cents) return "working capital"
  payment(w, f, cents)
  const receipt = { seat: f.seat, site, asset, slot, cents }
  const key = ["soil", f.seat, site, asset, slot].join("/")
  const cap = asset === "field" ? 30 : 10
  const moisture = soilMoisture(w, p) + (draw(w, key + "/water") - 0.5) * 0.1 * cap
  p.sample = {
    tick: w.tick,
    moisture: Math.round(Math.min(cap, Math.max(0, moisture)) * 10) / 10,
    mineralNGrams: Math.max(0, Math.round(p.soil.mineralNGrams + (draw(w, key + "/n") - 0.5) * 200)),
  }
  w.events.push({ ...receipt, kind: "soilSample", ...p.sample })
  return undefined
}

// Clear interval flows before dispatch, since application is an ordinary action.
export function openInterval(w: World) {
  for (const p of w.plots) {
    p.soil.flow = zeroFlows()
    delete p.drainage
  }
}

function exportNitrogen(w: World, p: Plot) {
  if (!p.drainage) return
  const capacity = recipe(p.asset === "field" ? "cereal" : "picking").water
  leach(p.soil, p.drainage, capacity, w.initial.setup.agronomy?.leachingBps ?? 0)
}

export function progressPlots(w: World) {
  const active = new Map<Plot, Job>()
  for (const j of w.jobs) {
    const p = plotFor(w, j)
    if (p) active.set(p, j)
  }
  for (const p of w.plots) {
    const j = active.get(p)
    if (p.orchard) {
      bloomExposure(w, p)
      progressOrchard(p.orchard, !!j, w.climate.heat)
    }
    mineralize(p.soil, (j?.moisture ?? p.moisture) > 0)
    if (!j) exportNitrogen(w, p)
  }
}

export function feedCrop(w: World, j: Job, waiting: boolean) {
  const crop = cropName(j)
  if (!crop) return
  const p = plotFor(w, j)
  if (!p) throw new Error("Missing crop plot")
  exportNitrogen(w, p)
  cropExposure(w, j)
  if (!waiting) nutrition(p.soil, j, crop, w.tick)
}

export function harvest(w: World, j: Job, potential: number) {
  const crop = cropName(j)
  if (!crop) return Math.floor(potential)
  const p = plotFor(w, j)
  if (!p) throw new Error("Missing harvest plot")
  const n = p.soil.cropNGrams / soilRules.crops[crop].demand
  const bearing = p.orchard ? orchardFactor(p.orchard) : 1
  const retained = cerealRetention(w, j)
  const remaining = fieldRetention(w, p, j)
  const quantity = Math.floor(
    Math.min(potential, n * recipe(crop).yield) * bearing * retained * remaining,
  )
  returnResidue(p.soil, crop, quantity)
  if (p.orchard) harvestOrchard(p.orchard, j.demand > 0 ? j.actual / j.demand : 0)
  p.history.push({ tick: w.tick + 1, crop, quantity })
  if (p.history.length > soilRules.historyLimit) p.history.shift()
  p.harvests++
  return quantity
}
