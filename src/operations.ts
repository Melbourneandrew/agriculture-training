import { fleetAction, moveTrucks, addTruck } from "./fleet.ts"
import { startWater, finishWater } from "./hydrology.ts"
import { recordInput, recordOutput, grams } from "./materials.ts"
import { reserveSlot, service, install, useMachine, runChillers } from "./equipment.ts"
import { terms } from "./setup.ts"
import { tend, grow } from "./water.ts"
import { costs, recipe, type Action, type Site } from "./catalog.ts"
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

function start(w: World, f: Firm, a: Command<"start">): Outcome {
  const depot = at(f, a.site),
    r = recipe(a.recipe)
  const slot = reserveSlot(w, f, a.site, r.asset, r.ticks)
  if (slot === undefined) return "no available facility with sufficient condition"
  if (f.cash < r.cents) return "working capital"
  if (w.water < r.water) return "water unavailable"
  if (r.input && quantity(depot, r.input) < r.units) return "missing input"
  if (r.input) remove(depot, r.input, r.units)
  payment(w, f, r.cents)
  w.water -= r.water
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
    due: w.tick + r.ticks,
    stress: 0,
  }
  startWater(w, job)
  recordInput(w, job)
  w.jobs.push(job)
  return undefined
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

export function operate(w: World, f: Firm, a: Action): Outcome {
  if (a.type === "inspect" || a.type === "irrigate") return tend(w, f, a)
  if (a.type === "service") return service(w, f, a)
  if (["ship", "reposition", "refuel", "repair"].includes(a.type)) return fleetAction(w, f, a)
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
    default:
      return "invalid phase"
  }
}

function age(
  w: World,
  seat: number,
  stock: Lot[],
  capacity: number,
  place: string,
  truck?: number,
): Lot[] {
  const result: Lot[] = []
  const rate = w.climate.heat ? 6 : 4
  for (const l of stock.toSorted((a, b) => a.remaining - b.remaining)) {
    const protectedUnits = Math.min(capacity, l.quantity)
    capacity -= protectedUnits
    for (const [n, loss] of [
      [protectedUnits, 1],
      [l.quantity - protectedUnits, rate],
    ] as const) {
      if (n === 0) continue
      if (l.remaining > loss) result.push({ ...l, remaining: l.remaining - loss, quantity: n })
      else
        w.events.push({
          seat,
          kind: "spoilage",
          ...(truck === undefined ? {} : { truck }),
          place,
          good: l.good,
          quantity: n,
          grams: grams(l.good, n),
        })
    }
  }
  return result
}

function cool(w: World, f: Firm, site: Site): void {
  const d = at(f, site)
  const n = d.cooling && !w.climate.outage ? runChillers(w, d, Math.floor(f.cash / 65)) : 0
  if (n) payment(w, f, n * 65)
  if (d.cooling) w.events.push({ seat: f.seat, kind: "cooling", site, active: n, fee: n * 65 })
  d.stock = age(w, f.seat, d.stock, n * 40, site)
}

// Interest uses an integer carry in cent-ticks. Cash and external settlement move separately.
function settle(w: World, f: Firm, next: number): void {
  f.accrued += f.debt * terms(w.initial.setup).annualInterestBps
  const interest = Math.floor(f.accrued / 14600000)
  f.debt += interest
  f.accrued %= 14600000
  if (interest) w.events.push({ seat: f.seat, kind: "interest", cents: interest })
  f.receipts = f.receipts.filter((r) => {
    if (r.due > next) return true
    f.cash += r.cents
    w.events.push({ seat: f.seat, kind: "settlement", cents: r.cents })
    return false
  })
}

function process(w: World, next: number): void {
  w.jobs = w.jobs.filter((j) => {
    const r = recipe(j.recipe)
    useMachine(at(firm(w, j.owner), j.site), r.asset, j.slot)
    grow(w, j)
    const exposed = r.asset === "pond"
    if (w.climate.heat && exposed) j.stress++
    if (j.due > next) return true
    finishWater(w, j)
    const factor = j.demand ? Math.max(0, 1 - 1.25 * (1 - j.actual / j.demand)) : 1
    const amount = Math.floor(r.yield * factor * (1 - (0.45 * j.stress) / r.ticks))
    recordOutput(w, j, amount)
    if (amount) at(firm(w, j.owner), j.site).stock.push(lot(r.good, amount))
    w.events.push({
      seat: j.owner,
      kind: "output",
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
    for (const s of w.initial.setup.sites) cool(w, f, s.id)
    settle(w, f, next)
  }
  for (const s of w.shipments) s.cargo = age(w, s.owner, s.cargo, 0, "road", s.truck)
  moveTrucks(w, next)
  process(w, next)
}
