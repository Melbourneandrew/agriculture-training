import { backup, handleIncident, isIncident } from "./incident.ts"
import { mayWithdraw } from "./rights.ts"
import { delayHarvest, policyIssue } from "./plot-hazards.ts"
import { file } from "./office/case.ts"
import { planting, weigh } from "./office/season.ts"
import { fleetAction, moveTrucks, addTruck } from "./fleet.ts"
import { ready, newPlot } from "./plot-state.ts"
import { manage, progressPlots, feedCrop, harvest } from "./plots.ts"
import { startWater, finishWater, idleWater } from "./hydrology.ts"
import { interruptedCapacity, recognizeLoss } from "./cold-cover.ts"
import { agePortion } from "./cold-chain.ts"
import { recordInput, recordOutput } from "./materials.ts"
import { reserveSlot, service, install, useMachine, chillerSlots, equipmentRules } from "./equipment.ts"
import { settle } from "./finance.ts"
import { tend, grow } from "./water.ts"
import { costs, recipe, type Action } from "./catalog.ts"
import {
  at,
  firm,
  lot,
  payment,
  quantity,
  remove,
  type Job,
  type World,
  type Firm,
  type Lot,
} from "./world.ts"

type Command<T extends string> = Extract<Action, { type: T }>
type Outcome = string | undefined

function checkWithdrawal(w: World, a: Command<"start">) {
  const invalidPolicy = policyIssue(w, a)
  if (invalidPolicy) return invalidPolicy
  if (a.water === undefined) return undefined
  const r = recipe(a.recipe)
  if (r.asset !== "field" && r.asset !== "orchard") return "only outdoor jobs accept initial water"
  return a.water > r.water ? "excessive initial withdrawal" : undefined
}
function selectSlot(w: World, f: Firm, a: Command<"start">) {
  const r = recipe(a.recipe)
  const eligible = r.asset === "orchard" ? (slot: number) => ready(w, f.seat, a.site, slot) : undefined
  return reserveSlot(w, f, a.site, r.asset, r.ticks, a.slot, eligible)
}
function justBound(w: World, seat: number, a: Command<"start">, slot: number) {
  const c = w.offices[seat]?.cover
  return a.recipe === "cereal" && c?.bound === w.tick && a.site === c.site && slot === c.slot
}
function start(w: World, f: Firm, a: Command<"start">): Outcome {
  const depot = at(f, a.site),
    r = recipe(a.recipe)
  const issue = checkWithdrawal(w, a)
  if (issue) return issue
  const slot = selectSlot(w, f, a)
  if (slot === undefined) return "no eligible slot, check availability, condition and maturity"
  if (justBound(w, f.seat, a, slot)) return "Plant on a later tick after binding"
  if (f.cash < r.cents) return "working capital"
  const withdrawal = a.water ?? r.water
  if (!mayWithdraw(w, f.seat, withdrawal)) return "water unavailable"
  if (r.input && quantity(depot, r.input) < r.units) return "missing input"
  if (r.input) remove(depot, r.input, r.units)
  payment(w, f, r.cents)
  w.water -= withdrawal
  begin(w, f, a, slot, withdrawal)
  return undefined
}
function begin(w: World, f: Firm, a: Command<"start">, slot: number, withdrawal: number) {
  const job: Job = {
    slot,
    id: w.nextJob++,
    reading: null,
    moisture: 0,
    demand: 0,
    actual: 0,
    owner: f.seat,
    site: a.site,
    recipe: a.recipe,
    due: w.tick + recipe(a.recipe).ticks,
    stress: 0,
    ...(a.harvestPolicy ? { harvestPolicy: a.harvestPolicy } : {}),
  }
  startWater(w, job, withdrawal)
  recordInput(w, job)
  w.jobs.push(job)
  planting(w, job)
}

function build(w: World, f: Firm, a: Command<"build">): Outcome {
  const amount = costs[a.asset],
    site = at(f, a.site)
  const allowed = w.initial.setup.sites.find((x) => x.id === a.site)?.buildable
  if (allowed && !allowed.includes(a.asset)) return "construction restricted"
  if (f.cash < amount) return "working capital"
  if (site.assets[a.asset] >= 4) return "site limit"
  payment(w, f, amount)
  site.assets[a.asset]++
  if (a.asset === "truck") addTruck(w, f.seat, a.site)
  else install(site, a.asset)
  if (a.asset === "field" || a.asset === "orchard")
    w.plots.push(
      newPlot({ owner: f.seat, site: a.site, asset: a.asset, slot: site.assets[a.asset] - 1 }),
    )
  return undefined
}

function credit(w: World, f: Firm, a: Command<"borrow" | "repay">): Outcome {
  const cents = a.type === "borrow" ? a.cents : -a.cents
  if (f.debt + cents > f.creditLimitCents && cents > 0) return "credit limit"
  if (f.debt + cents < 0 || f.cash + cents < 0) return "repayment exceeds available funds or debt"
  f.debt += cents
  payment(w, f, -cents)
  return undefined
}

type Direct = Exclude<Action, { type: "buy" | "sell" | "future" | "tariff" }>
function isFleetAction(a: Direct) {
  return a.type === "ship" || a.type === "reposition" || a.type === "refuel" || a.type === "repair"
}
export function operate(w: World, f: Firm, a: Direct): Outcome {
  if (isIncident(a)) return handleIncident(w, f, a)
  if (a.type === "office") return file(w, f, a)
  if (a.type === "sample_soil" || a.type === "fertilize") return manage(w, f, a)
  if (a.type === "inspect" || a.type === "irrigate") return tend(w, f, a)
  if (a.type === "service") return service(w, f, a)
  if (isFleetAction(a)) return fleetAction(w, f, a)
  return basic(w, f, a)
}
function basic(w: World, f: Firm, a: Command<"build" | "start" | "borrow" | "repay" | "cool">): Outcome {
  switch (a.type) {
    case "build":
      return build(w, f, a)
    case "start":
      return start(w, f, a)
    case "borrow":
    case "repay":
      return credit(w, f, a)
    case "cool":
      at(f, a.site).cooling = a.enabled
      return undefined
  }
}

function age(
  w: World,
  seat: number,
  stock: Lot[],
  capacity: number,
  place: string,
  truck?: number,
  interrupted = 0,
): Lot[] {
  const result: Lot[] = []
  const rate = w.climate.heat ? 6 : 4
  for (const l of stock.toSorted((a, b) => a.remaining - b.remaining)) {
    const perishable = l.good === "fertilizer" ? 0 : l.quantity
    const protectedUnits = Math.min(capacity, perishable)
    capacity -= protectedUnits
    const missed = Math.min(interrupted, perishable)
    interrupted -= missed
    for (const [n, loss] of [
      [protectedUnits, 1],
      [l.quantity - protectedUnits, l.good === "fertilizer" ? 4 : rate],
    ] as const) {
      if (n === 0) continue
      const survivor = agePortion(
        w,
        { ...l, quantity: n },
        { seat, place, truck, loss, interrupted: loss === 1 ? 0 : Math.max(0, missed - protectedUnits) },
      )
      if (survivor) result.push(survivor)
    }
  }
  return result
}

// The no-outage schedule spends a shared budget in site order. During a
// blackout it establishes lost capacity without charging cash or machine wear.
function cool(w: World, f: Firm) {
  const { chillerFeeCents, chillerUnits } = equipmentRules
  let affordable = Math.floor(f.cash / chillerFeeCents)
  for (const { id: site } of w.initial.setup.sites) {
    const d = at(f, site)
    const slots = chillerSlots(w, d, affordable)
    affordable -= slots.length
    const active = w.climate.outage ? [] : slots
    for (const slot of active) useMachine(d, "chiller", slot)
    const fee = active.length * chillerFeeCents
    if (fee) payment(w, f, fee)
    if (d.cooling) w.events.push({ seat: f.seat, kind: "cooling", site, active: active.length, fee })
    const missed = interruptedCapacity(w, f, site, slots.length * chillerUnits)
    const reserve = backup(w, f.seat, site)
    d.stock = age(w, f.seat, d.stock, active.length * chillerUnits + reserve, site, undefined, missed)
  }
}

function process(w: World, next: number): void {
  w.jobs = w.jobs.filter((j) => {
    const r = recipe(j.recipe)
    grow(w, j)
    const waiting = delayHarvest(w, j)
    feedCrop(w, j, waiting)
    if (waiting) return true
    useMachine(at(firm(w, j.owner), j.site), r.asset, j.slot)
    const exposed = r.asset === "pond"
    if (w.climate.heat && exposed) j.stress++
    if (j.due > next) return true
    finishWater(w, j)
    const factor = j.demand ? Math.max(0, 1 - 1.25 * (1 - j.actual / j.demand)) : 1
    const amount = harvest(w, j, r.yield * factor * (1 - (0.45 * j.stress) / r.ticks))
    recordOutput(w, j, amount)
    if (amount) at(firm(w, j.owner), j.site).stock.push({ ...lot(r.good, amount), originJob: j.id })
    weigh(w, j, amount)
    w.events.push({
      seat: j.owner,
      kind: "output",
      job: j.id,
      slot: j.slot,
      recipe: j.recipe,
      good: r.good,
      quantity: amount,
      site: j.site,
      stress: j.stress,
      waterUsed: j.actual,
      demand: j.demand,
    })
    return false
  })
}

export function elapse(w: World): void {
  const next = w.tick + 1
  for (const f of w.firms) {
    cool(w, f)
    recognizeLoss(w, f)
    settle(w, f, next)
  }
  for (const s of w.shipments) s.cargo = age(w, s.owner, s.cargo, 0, "road", s.truck)
  moveTrucks(w, next)
  idleWater(w)
  progressPlots(w)
  process(w, next)
}
