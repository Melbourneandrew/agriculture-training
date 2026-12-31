import { calendar } from "./calendar.ts"
import { debit, validRights } from "./rights.ts"
import { recipe } from "./catalog.ts"
import { plotFor, type Plot } from "./plot-state.ts"
import type { Job, World } from "./world.ts"

// Private flows over the most recent interval, in synthetic water units.
// Basin storage and withdrawals are integer-valued. Root stores are continuous.
export function emptyWaterBudget() {
  return {
    inflow: 0,
    overflow: 0,
    pulseOnPlots: 0,
    routed: 0,
    returnSpill: 0,
    planting: 0,
    irrigation: 0,
    processUse: 0,
    conveyanceLoss: 0,
    irrigationRunoff: 0,
    fieldRain: 0,
    rainRetained: 0,
    rainRunoff: 0,
    evapotranspiration: 0,
    idleEvaporation: 0,
  }
}
export type WaterBudget = ReturnType<typeof emptyWaterBudget>

export function fillBasin(w: World, rain: number, dry: boolean): number {
  const { capacity, catchment = 1 } = w.initial.setup.water
  w.waterBudget = emptyWaterBudget()
  const b = w.waterBudget
  b.inflow = (rain + Number(!dry)) * catchment
  for (const pulse of w.initial.setup.water.pulses ?? []) {
    if (pulse.tick !== w.tick) continue
    b.inflow += pulse.basinUnits
    b.pulseOnPlots += pulse.plotUnits
    w.events.push({ seat: null, kind: "floodPulse", ...pulse })
  }
  b.overflow = Math.max(0, w.water + b.inflow - capacity)
  const added = b.inflow - b.overflow
  w.water += added
  return added
}

export function outdoor(j: Job): boolean {
  const asset = recipe(j.recipe).asset
  return asset === "field" || asset === "orchard"
}

function capacity(p: Plot) {
  return recipe(p.asset === "field" ? "cereal" : "picking").water
}

// Job and plot never both hold the same water. A probe has to resolve custody.
export function soilMoisture(w: World, p: Plot): number {
  const active = w.jobs.find(
    (j) =>
      j.owner === p.owner &&
      j.site === p.site &&
      j.slot === p.slot &&
      recipe(j.recipe).asset === p.asset,
  )
  return active?.moisture ?? p.moisture
}

function plotOf(w: World, j: Job): Plot {
  const p = plotFor(w, j)
  if (!p) throw new Error("Missing outdoor plot")
  return p
}

export function deliveryBps(config: World["initial"]["setup"]["water"]) {
  return config.deliveryBps ?? 8500
}

function applyWater(w: World, j: Job, n: number) {
  const applied = n * (deliveryBps(w.initial.setup.water) / 10000)
  const retained = Math.min(applied, recipe(j.recipe).water - j.moisture)
  j.moisture += retained
  w.waterBudget.conveyanceLoss += n - applied
  w.waterBudget.irrigationRunoff += applied - retained
  if (w.initial.setup.agronomy?.leachingBps) drain(w, plotOf(w, j), applied - retained)
}

// The caller debits the basin. Existing moisture is available before a top-up.
// Indoor water is consumed at the process boundary, without an implied return.
export function startWater(w: World, j: Job, withdrawal = recipe(j.recipe).water): void {
  if (!outdoor(j)) {
    debit(w, j.owner, withdrawal, "process")
    w.waterBudget.processUse += withdrawal
    j.moisture = 0
    return
  }
  const p = plotOf(w, j)
  j.moisture = p.moisture
  p.moisture = 0
  debit(w, j.owner, withdrawal, "planting")
  w.waterBudget.planting += withdrawal
  applyWater(w, j, withdrawal)
}

export function irrigate(w: World, j: Job, n: number): void {
  w.water -= n
  debit(w, j.owner, n, "irrigation")
  w.waterBudget.irrigation += n
  applyWater(w, j, n)
}

function drain(w: World, p: Plot, n: number) {
  if (w.initial.setup.agronomy?.leachingBps) p.drainage = (p.drainage ?? 0) + n
}

// Direct basin inflow and rain over each plot are separate external inputs.
function wet(w: World, p: Plot | undefined, moisture: number, cap: number) {
  const rain = w.climate.rain * cap * 0.004 + w.waterBudget.pulseOnPlots
  const infiltrated = Math.min(rain, w.initial.setup.water.infiltrationLimit ?? rain)
  const total = moisture + infiltrated
  const runoff = rain - infiltrated + Math.max(0, total - cap)
  w.waterBudget.fieldRain += rain
  w.waterBudget.rainRunoff += runoff
  w.waterBudget.rainRetained += Math.min(infiltrated, cap - moisture)
  if (p) drain(w, p, runoff)
  return Math.min(cap, total)
}

export function rainOnField(w: World, j: Job): number {
  return wet(
    w,
    w.initial.setup.agronomy?.leachingBps ? plotOf(w, j) : undefined,
    j.moisture,
    recipe(j.recipe).water,
  )
}

function wholeBoundary(total: number, plots: number) {
  // Repeated additions of e.g. 0.6 can leave a whole unit just below
  // the routing boundary. Snap only within the summation roundoff budget.
  const nearest = Math.round(total)
  const tolerance = Math.min(1e-8, Number.EPSILON * (plots + 8) * Math.max(1, total))
  return Math.abs(total - nearest) <= tolerance ? nearest : total
}

// End-of-tick rainfall runoff cannot be spent during dispatch. Retain the
// fractional remainder in transit until it can credit an integer basin unit.
export function routeRunoff(w: World) {
  const water = w.initial.setup.water
  if (!water.routeRainRunoff) return
  const b = w.waterBudget
  const total = (w.runoffCarry ?? 0) + b.rainRunoff
  const available = wholeBoundary(total, w.plots.length)
  b.routed = Math.floor(available)
  w.runoffCarry = available - b.routed
  b.returnSpill = Math.max(0, w.water + b.routed - water.capacity)
  w.water += b.routed - b.returnSpill
  // Keep the integrated runoff ledger private, like exact root-zone stores.
}

function evaporationLimit(w: World, cap: number) {
  return cap * (w.climate.heat ? 0.002 : 0.001)
}

// Call before harvest. Occupied plots receive rain only through crop growth.
export function idleWater(w: World): void {
  const occupied = new Set(w.jobs.filter(outdoor).map((j) => plotOf(w, j)))
  for (const p of w.plots) {
    if (occupied.has(p)) continue
    const cap = capacity(p)
    const available = wet(w, p, p.moisture, cap)
    const evaporated = Math.min(available, evaporationLimit(w, cap))
    w.waterBudget.idleEvaporation += evaporated
    p.moisture = available - evaporated
  }
}

export function finishWater(w: World, j: Job): void {
  if (!outdoor(j)) return
  plotOf(w, j).moisture = j.moisture
  j.moisture = 0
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
    after.water ===
      available -
        processUse -
        planting -
        irrigation +
        after.waterBudget.routed -
        after.waterBudget.returnSpill
  )
}

function stored(w: World): number {
  const idle = w.plots.reduce((sum, p) => sum + p.moisture, 0)
  return w.jobs.reduce((sum, j) => sum + j.moisture, idle)
}

function uptake(w: World): number {
  return w.jobs.reduce((sum, j) => sum + j.actual, 0)
}

function close(a: number, b: number): boolean {
  // Allow round-off across thousands of concurrent jobs. No tolerance on basin debits.
  return Math.abs(a - b) <= 1e-8 + 1e-12 * Math.max(Math.abs(a), Math.abs(b))
}

function validStores(w: World) {
  if (!w.plots.every((p) => p.moisture >= 0 && p.moisture <= capacity(p))) return false
  const occupied = new Set<Plot>()
  for (const j of w.jobs) {
    const cap = outdoor(j) ? recipe(j.recipe).water : 0
    if (!(j.moisture >= 0 && j.moisture <= cap)) return false
    if (!outdoor(j)) continue
    const p = plotFor(w, j)
    if (!p || p.moisture !== 0 || occupied.has(p)) return false
    occupied.add(p)
  }
  return true
}

function address(p: Plot): string {
  return [p.owner, p.site, p.asset, p.slot].join("/")
}

// A global balance alone would accept equal and opposite errors on fallow plots.
// Exclude slots active on either side, including those just harvested.
function idleBalances(before: World, after: World) {
  const active = new Set<string>()
  for (const j of [...before.jobs, ...after.jobs]) {
    if (outdoor(j)) active.add([j.owner, j.site, recipe(j.recipe).asset, j.slot].join("/"))
  }
  const prior = new Map(before.plots.map((p) => [address(p), p.moisture]))
  let loss = 0
  for (const p of after.plots) {
    const key = address(p)
    if (active.has(key)) continue
    const cap = capacity(p)
    const rain = after.climate.rain * cap * 0.004 + after.waterBudget.pulseOnPlots
    const wet = Math.min(
      cap,
      (prior.get(key) ?? 0) + Math.min(rain, after.initial.setup.water.infiltrationLimit ?? rain),
    )
    const expected = Math.max(0, wet - evaporationLimit(after, cap))
    if (!close(p.moisture, expected)) return false
    loss += wet - expected
  }
  return close(loss, after.waterBudget.idleEvaporation)
}

function carryValid(total: number, routed: number, carry: number | undefined) {
  return (
    carry !== undefined &&
    carry >= 0 &&
    carry < 1 &&
    close(total, routed + carry) &&
    Number.isSafeInteger(routed)
  )
}
function runoffBalances(before: World, after: World) {
  const b = after.waterBudget
  const water = before.initial.setup.water
  if (!water.routeRainRunoff) return !b.routed && !b.returnSpill && after.runoffCarry === undefined
  const total = (before.runoffCarry ?? 0) + b.rainRunoff
  if (b.routed !== Math.floor(wholeBoundary(total, after.plots.length))) return false
  if (!carryValid(total, b.routed, after.runoffCarry) || after.water > water.capacity) return false
  return !b.returnSpill || after.water === water.capacity
}
function inputs(before: World, after: World) {
  const b = after.waterBudget
  const config = before.initial.setup.water
  const pulses = config.pulses?.filter((p) => p.tick === before.tick) ?? []
  const pulse = pulses.reduce((n, p) => n + p.plotUnits, 0)
  const extra = pulses.reduce((n, p) => n + p.basinUnits, 0)
  const supply = config.catchment ?? 1
  const base = (after.climate.rain + Number(!calendar(before).dry)) * supply + extra
  if (b.inflow !== base) return false
  const gross = b.irrigation + b.planting
  const expected = gross * (1 - deliveryBps(config) / 10000)
  return b.pulseOnPlots === pulse && close(expected, b.conveyanceLoss)
}

function rainBalances(after: World) {
  const b = after.waterBudget
  const expectedRain = after.plots.reduce(
    (sum, p) => sum + after.climate.rain * capacity(p) * 0.004 + b.pulseOnPlots,
    0,
  )
  if (!close(expectedRain, b.fieldRain) || !close(b.fieldRain, b.rainRetained + b.rainRunoff))
    return false
  return true
}
export function verifyWater(before: World, after: World): boolean {
  const b = after.waterBudget
  if (!Object.values(b).every((n) => Number.isFinite(n) && n >= 0)) return false
  if (!inputs(before, after) || !runoffBalances(before, after) || !validRights(before, after))
    return false
  if (!basinBalances(before, after)) return false
  if (!validStores(after) || !idleBalances(before, after)) return false
  if (!rainBalances(after)) return false
  const incoming = stored(before) + b.planting + b.irrigation + b.fieldRain
  const outgoing =
    b.conveyanceLoss + b.irrigationRunoff + b.rainRunoff + b.evapotranspiration + b.idleEvaporation
  if (!close(incoming, stored(after) + outgoing)) return false
  const harvested = after.events.reduce(
    (sum, e) => (e.kind === "output" ? sum + Number(e.waterUsed) : sum),
    0,
  )
  return close(uptake(before) + b.evapotranspiration, uptake(after) + harvested)
}
