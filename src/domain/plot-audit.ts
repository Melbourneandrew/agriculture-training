import { recipe } from "./catalog.ts"
import { balancedSoil, newSoil, soilRules, cropName, type Crop } from "./nutrients.ts"
import { canPick, progressOrchard, newOrchard, harvestOrchard } from "./orchard.ts"
import { plotFor, type Plot } from "./plot-state.ts"
import type { World, Event, Job } from "./world.ts"

function key(p: Plot) {
  return [p.owner, p.site, p.asset, p.slot].join("/")
}

interface Completion {
  crop: Crop
  quantity: number
  satisfaction: number
}

function validStand(
  prior: Plot | undefined,
  p: Plot,
  active: boolean,
  heat: boolean,
  done: Completion | undefined,
) {
  if (p.asset === "field") return p.orchard === null
  const actual = p.orchard
  if (!actual) return false
  const expected = prior?.orchard ? { ...prior.orchard } : newOrchard()
  if (active && !canPick(expected)) return false
  progressOrchard(expected, active, heat)
  if (done) harvestOrchard(expected, done.satisfaction)
  return (
    actual.ageTicks === expected.ageTicks &&
    actual.recoveryTicks === expected.recoveryTicks &&
    actual.reservesBps === expected.reservesBps
  )
}

function validHistory(
  p: Plot,
  previous: Pick<Plot, "history" | "harvests"> = { harvests: 0, history: [] },
  tick: number,
  done: Completion | undefined,
) {
  if (p.harvests !== previous.harvests + Number(!!done)) return false
  const rows = previous.history.slice()
  if (done) rows.push({ tick, crop: done.crop, quantity: done.quantity })
  if (rows.length > soilRules.historyLimit) rows.shift()
  if (rows.length !== p.history.length) return false
  const exported = done ? done.quantity * soilRules.crops[done.crop].exportedPerUnit : 0
  if (exported !== p.soil.flow.exported) return false
  return rows.every((row, i) => {
    const saved = p.history[i]
    return saved && saved.tick === row.tick && saved.crop === row.crop && saved.quantity === row.quantity
  })
}

function matches(e: Event, j: Job, conversion: Event | undefined) {
  return (
    e.job === j.id &&
    e.slot === j.slot &&
    e.seat === j.owner &&
    e.site === j.site &&
    e.recipe === j.recipe &&
    e.good === recipe(j.recipe).good &&
    e.quantity === conversion?.quantity
  )
}

function completion(e: Event, crop: Crop): Completion | undefined {
  const { quantity, waterUsed, demand } = e
  if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity < 0) return
  if (typeof waterUsed !== "number" || typeof demand !== "number") return
  const satisfaction = waterUsed / demand
  if (!Number.isFinite(satisfaction) || satisfaction < 0 || satisfaction > 1) return
  return { crop, quantity, satisfaction }
}

function cropOutput(e: Event): e is Event & { recipe: Crop } {
  return e.kind === "output" && typeof e.recipe === "string" && Object.hasOwn(soilRules.crops, e.recipe)
}

// All current outdoor jobs span multiple ticks. Join each finishing job from
// the prior world to both its output and its material conversion by identity.
function completions(before: World, w: World) {
  const byPlot = new Map<string, Completion>()
  const due = new Map(before.jobs.filter((j) => j.due === w.tick && cropName(j)).map((j) => [j.id, j]))
  const converted = new Map(w.events.filter((e) => e.kind === "conversion").map((e) => [e.job, e]))
  for (const e of w.events) {
    if (!cropOutput(e)) continue
    const j = typeof e.job === "number" ? due.get(e.job) : undefined
    if (!j || !matches(e, j, converted.get(j.id))) return
    const p = plotFor(before, j)
    const done = completion(e, e.recipe)
    if (!p || !done || byPlot.has(key(p))) return
    byPlot.set(key(p), done)
    due.delete(j.id)
  }
  return due.size ? undefined : byPlot
}

function addresses(w: World) {
  const expected = new Set<string>()
  for (const f of w.firms)
    for (const [site, d] of Object.entries(f.depots)) {
      for (const kind of ["field", "orchard"] as const) {
        for (let i = 0; i < d.assets[kind]; i++) expected.add([f.seat, site, kind, i].join("/"))
      }
    }
  return expected
}

function purchases(w: World) {
  const sums = new Map<string, number>()
  for (const e of w.events)
    if (e.kind === "fertilizer") {
      const k = [e.seat, e.site, e.asset, e.slot].join("/")
      sums.set(k, (sums.get(k) ?? 0) + Number(e.grams))
    }
  return sums
}

function validChange(
  prev: Plot | undefined,
  p: Plot,
  w: World,
  occupied: boolean,
  harvest: Completion | undefined,
) {
  return (
    (occupied || p.soil.cropNGrams === 0) &&
    validStand(prev, p, occupied || !!harvest, w.climate.heat, harvest) &&
    validHistory(p, prev, w.tick, harvest) &&
    balancedSoil(prev?.soil ?? newSoil(), p.soil)
  )
}

export function verifyPlots(before: World, w: World) {
  const done = completions(before, w)
  if (!done) return false
  const prior = new Map(before.plots.map((p) => [key(p), p]))
  const occupied = new Set(w.jobs.map((j) => plotFor(w, j)))
  const expected = addresses(w)
  const payments = purchases(w)
  for (const p of w.plots) {
    const k = key(p)
    const prev = prior.get(k)
    const harvest = done.get(k)
    if (!expected.delete(k) || !validChange(prev, p, w, occupied.has(p), harvest)) return false
    if ((payments.get(k) ?? 0) !== p.soil.flow.purchased) return false
    payments.delete(k)
    prior.delete(k)
  }
  return !prior.size && !expected.size && !payments.size
}
