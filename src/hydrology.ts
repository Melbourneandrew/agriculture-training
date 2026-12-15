import { recipe } from "./catalog.ts"
import type { Job, World } from "./world.ts"

// Private flows over the most recent interval, in synthetic water units.
// Basin storage and withdrawals are integer-valued. Root stores are continuous.
export function emptyWaterBudget() {
  return {
    inflow: 0,
    overflow: 0,
    planting: 0,
    irrigation: 0,
    processUse: 0,
    conveyanceLoss: 0,
    irrigationRunoff: 0,
    fieldRain: 0,
    rainRunoff: 0,
    evapotranspiration: 0,
    residualAtHarvest: 0,
  }
}
export type WaterBudget = ReturnType<typeof emptyWaterBudget>

export function fillBasin(w: World, rain: number, dry: boolean): number {
  const { capacity, catchment = 1 } = w.initial.setup.water
  w.waterBudget = emptyWaterBudget()
  const b = w.waterBudget
  b.inflow = (rain + Number(!dry)) * catchment
  b.overflow = Math.max(0, w.water + b.inflow - capacity)
  const added = b.inflow - b.overflow
  w.water += added
  return added
}

export function outdoor(j: Job): boolean {
  return j.recipe === "cereal" || j.recipe === "picking"
}

const efficiency = 0.85

// The caller debits the basin. Only outdoor jobs have a root-zone store.
// Indoor water is consumed at the process boundary, without an implied return.
export function startWater(w: World, j: Job): void {
  const n = recipe(j.recipe).water
  if (!outdoor(j)) {
    w.waterBudget.processUse += n
    j.moisture = 0
    return
  }
  j.moisture = n * efficiency
  w.waterBudget.planting += n
  w.waterBudget.conveyanceLoss += n - j.moisture
}

export function irrigate(w: World, j: Job, n: number): void {
  const applied = n * efficiency
  const retained = Math.min(applied, recipe(j.recipe).water - j.moisture)
  w.water -= n
  j.moisture += retained
  w.waterBudget.irrigation += n
  w.waterBudget.conveyanceLoss += n - applied
  w.waterBudget.irrigationRunoff += applied - retained
}

// Rain on planted area is a separate input from rain on the catchment.
export function rainOnField(w: World, j: Job): number {
  const cap = recipe(j.recipe).water
  const rain = w.climate.rain * cap * 0.004
  const total = j.moisture + rain
  w.waterBudget.fieldRain += rain
  w.waterBudget.rainRunoff += Math.max(0, total - cap)
  return Math.min(cap, total)
}

export function finishWater(w: World, j: Job): void {
  // A root store currently ends with its crop. Its water exits the model.
  w.waterBudget.residualAtHarvest += j.moisture
}

function basinReceipts(w: World, cut: number): boolean {
  const b = w.waterBudget
  let removed = 0
  let pumped = 0
  let added = 0
  for (const e of w.events) {
    if (e.kind === "waterCut") removed += Number(e.removed)
    if (e.kind === "pump") pumped += Number(e.withdrawn)
    if (e.kind === "weather") added += Number(e.waterAdded)
  }
  return removed === cut && pumped === b.irrigation && added === b.inflow - b.overflow
}

function basinBalances(before: World, after: World): boolean {
  const { inflow, overflow, processUse, planting, irrigation } = after.waterBudget
  const { capacity } = before.initial.setup.water
  const full = before.water + inflow
  if (overflow !== Math.max(0, full - capacity)) return false
  let available = full - overflow
  for (const e of before.initial.setup.interventions ?? []) {
    if (e.type === "waterCut" && e.tick === before.tick) {
      available -= Math.floor((available * e.percent) / 100)
    }
  }
  return (
    basinReceipts(after, full - overflow - available) &&
    Number.isSafeInteger(after.water) &&
    after.water >= 0 &&
    after.water === available - processUse - planting - irrigation
  )
}

function stored(w: World): number {
  return w.jobs.reduce((sum, j) => sum + j.moisture, 0)
}

function uptake(w: World): number {
  return w.jobs.reduce((sum, j) => sum + j.actual, 0)
}

function close(a: number, b: number): boolean {
  // Allow round-off across thousands of concurrent jobs. No tolerance on basin debits.
  return Math.abs(a - b) <= 1e-8 + 1e-12 * Math.max(Math.abs(a), Math.abs(b))
}

export function verifyWater(before: World, after: World): boolean {
  const b = after.waterBudget
  if (!Object.values(b).every((n) => Number.isFinite(n) && n >= 0)) return false
  if (!basinBalances(before, after)) return false
  for (const j of after.jobs) {
    const cap = outdoor(j) ? recipe(j.recipe).water : 0
    if (!(j.moisture >= 0 && j.moisture <= cap)) return false
  }
  const incoming = stored(before) + b.planting + b.irrigation + b.fieldRain
  const outgoing =
    b.conveyanceLoss + b.irrigationRunoff + b.rainRunoff + b.evapotranspiration + b.residualAtHarvest
  if (!close(incoming, stored(after) + outgoing)) return false
  const harvested = after.events.reduce(
    (sum, e) => (e.kind === "output" ? sum + Number(e.waterUsed) : sum),
    0,
  )
  return close(uptake(before) + b.evapotranspiration, uptake(after) + harvested)
}
