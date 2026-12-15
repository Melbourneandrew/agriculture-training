import { draw } from "../core/kernel.ts"
import { recipe, type Action } from "./catalog.ts"
import { harvestOrchard, orchardFactor, progressOrchard } from "./orchard.ts"
import { cropName, mineralize, nutrition, returnResidue, soilRules, zeroFlows } from "./nutrients.ts"
import { soilMoisture } from "./hydrology.ts"
import { payment, type World, type Job, type Firm } from "./world.ts"
import { plotAt, plotFor, type Plot } from "./plot-state.ts"
type PlotAction = Extract<Action, { type: "sample_soil" | "fertilize" }>
export function manage(w: World, f: Firm, a: PlotAction): string | undefined {
  const { site, asset, slot } = a
  const p = plotAt(w, f.seat, site, asset, slot)
  if (!p) return "unknown plot"
  const cents =
    a.type === "sample_soil" ? soilRules.sampleCents : a.grams * soilRules.fertilizerCentsPerGram
  if (f.cash < cents) return "working capital"
  payment(w, f, cents)
  const receipt = { seat: f.seat, site, asset, slot, cents }
  if (a.type === "fertilize") {
    p.soil.mineralNGrams += a.grams
    p.soil.flow.purchased += a.grams
    w.events.push({ ...receipt, kind: "fertilizer", grams: a.grams })
  } else {
    const key = ["soil", f.seat, site, asset, slot].join("/")
    const cap = asset === "field" ? 30 : 10
    const moisture = soilMoisture(w, p) + (draw(w, key + "/water") - 0.5) * 0.1 * cap
    p.sample = {
      tick: w.tick,
      moisture: Math.round(Math.min(cap, Math.max(0, moisture)) * 10) / 10,
      mineralNGrams: Math.max(0, Math.round(p.soil.mineralNGrams + (draw(w, key + "/n") - 0.5) * 200)),
    }
    w.events.push({ ...receipt, kind: "soilSample", ...p.sample })
  }
  return undefined
}

// Clear interval flows before dispatch, since application is an ordinary action.
export function openInterval(w: World) {
  for (const p of w.plots) p.soil.flow = zeroFlows()
}

export function progressPlots(w: World) {
  const active = new Map<Plot, Job>()
  for (const j of w.jobs) {
    const p = plotFor(w, j)
    if (p) active.set(p, j)
  }
  for (const p of w.plots) {
    const j = active.get(p)
    if (p.orchard) progressOrchard(p.orchard, !!j, w.climate.heat)
    mineralize(p.soil, (j?.moisture ?? p.moisture) > 0)
  }
}

export function feedCrop(w: World, j: Job) {
  const crop = cropName(j)
  if (!crop) return
  const p = plotFor(w, j)
  if (!p) throw new Error("Missing crop plot")
  nutrition(p.soil, j, crop, w.tick)
}

export function harvest(w: World, j: Job, potential: number) {
  const crop = cropName(j)
  if (!crop) return Math.floor(potential)
  const p = plotFor(w, j)
  if (!p) throw new Error("Missing harvest plot")
  const n = p.soil.cropNGrams / soilRules.crops[crop].demand
  const bearing = p.orchard ? orchardFactor(p.orchard) : 1
  const quantity = Math.floor(Math.min(potential, n * recipe(crop).yield) * bearing)
  returnResidue(p.soil, crop, quantity)
  if (p.orchard) harvestOrchard(p.orchard, j.demand > 0 ? j.actual / j.demand : 0)
  p.history.push({ tick: w.tick + 1, crop, quantity })
  if (p.history.length > soilRules.historyLimit) p.history.shift()
  p.harvests++
  return quantity
}
